import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryHermitePatch,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { HumanJunctionBuildVariant } from "./HumanJunctionBuildVariant";
import type { HumanJunctionKind } from "./HumanJunctionKind";
import type { IHumanJunctionFixture } from "./IHumanJunctionFixture";

/** Convert skin-frame metres (+X forward, +Y up, +Z right) to sketch mm (left, up, forward). */
function toSketch([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-1000 * z, 1000 * y, 1000 * x];
}

function lerp3(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  return [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
    a[2] + t * (b[2] - a[2]),
  ];
}

function sampleSegment(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  count: number,
  tangent?: AutoMovieVector3Tuple,
  crease?: boolean,
  independentMargin?: boolean,
): AutoMovieGeometryHermitePatch.ICurve {
  const positions: AutoMovieVector3Tuple[] = Array.from({ length: count }, (_, i) =>
    lerp3(a, b, i / (count - 1)),
  );
  return {
    positions,
    ...(tangent !== undefined && { tangents: Array.from({ length: count }, () => tangent) }),
    ...(crease && { crease: true }),
    ...(independentMargin && { independentMargin: true }),
  };
}

/** Build a closed loft sketch along a skin-frame axis with measured elliptical sections. */
function makeEllipticalLoft(
  stations: readonly number[],
  radiusAt: (s: number) => readonly [number, number],
  axis: "x" | "y" | "z",
  center: AutoMovieVector3Tuple,
  detailMm: number,
  halfMm: number,
  ringCount: number = 16,
): IHumanSkinSketch {
  const [cx, cy, cz] = center;
  const pointAt = (s: number, a: number): AutoMovieVector3Tuple => {
    const [ra, rb] = radiusAt(s);
    const u: number = ra * AutoMovieGeometryMath.cos(a);
    const v: number = rb * AutoMovieGeometryMath.sin(a);
    if (axis === "y") return toSketch([cx + u, cy + s, cz + v]);
    if (axis === "z") return toSketch([cx + u, cy + v, cz + s]);
    return toSketch([cx + s, cy + v, cz + u]);
  };
  const firstS: number = stations[0]!;
  const lastS: number = stations[stations.length - 1]!;
  const [r0a, r0b] = radiusAt(firstS);
  const [r1a, r1b] = radiusAt(lastS);
  const cap0: number = 0.35 * Math.min(r0a, r0b);
  const cap1: number = 0.35 * Math.min(r1a, r1b);
  const capPoint = (s: number): AutoMovieVector3Tuple => {
    if (axis === "y") return toSketch([cx, cy + s, cz]);
    if (axis === "z") return toSketch([cx, cy, cz + s]);
    return toSketch([cx + s, cy, cz]);
  };
  return {
    detail: detailMm,
    half: halfMm,
    start: capPoint(firstS - cap0),
    end: capPoint(lastS + cap1),
    rows: stations.map((s) =>
      Array.from({ length: ringCount }, (_, i) => pointAt(s, (2 * Math.PI * i) / ringCount)),
    ),
  };
}

/**
 * Assemble a closed, outward-wound quad-patch network directly from a closed quad cage
 * by sharing one curve per undirected cage edge.
 */
function buildPatchesFromQuadCage(
  vertices: readonly AutoMovieVector3Tuple[],
  faces: readonly (readonly [number, number, number, number])[],
  faceOwners: readonly number[],
  parts: readonly string[],
  samplesPerEdge: number,
  options: {
    readonly creases?: ReadonlySet<string>;
    readonly independentFaces?: ReadonlySet<number>;
  } = {},
): AutoMovieGeometryHermitePatch.IInput {
  const edgeKey = (a: number, b: number): string => (a < b ? `${a}:${b}` : `${b}:${a}`);
  const curveMap: Map<string, number> = new Map();
  const curves: AutoMovieGeometryHermitePatch.ICurve[] = [];

  const getSide = (
    a: number,
    b: number,
    independent: boolean,
  ): AutoMovieGeometryHermitePatch.ISide => {
    const key: string = edgeKey(a, b);
    const isCrease: boolean = options.creases?.has(key) ?? false;
    if (independent) {
      const idx: number = curves.length;
      curves.push(
        sampleSegment(vertices[a]!, vertices[b]!, samplesPerEdge, undefined, isCrease, true),
      );
      return { curve: idx };
    }
    const existing: number | undefined = curveMap.get(key);
    if (existing !== undefined) {
      return { curve: existing, reverse: a > b };
    }
    const lo: number = a < b ? a : b;
    const hi: number = a < b ? b : a;
    const idx: number = curves.length;
    curves.push(
      sampleSegment(vertices[lo]!, vertices[hi]!, samplesPerEdge, undefined, isCrease, false),
    );
    curveMap.set(key, idx);
    return { curve: idx, reverse: a > b };
  };

  const patches: AutoMovieGeometryHermitePatch.IPatch[] = faces.map((face, fIdx) => {
    const [a, b, c, d] = face;
    const indep: boolean = options.independentFaces?.has(fIdx) ?? false;
    return {
      owner: faceOwners[fIdx]!,
      south: getSide(a, b, indep),
      north: getSide(d, c, indep),
      west: getSide(a, d, indep),
      east: getSide(b, c, indep),
      stationRange: [fIdx / faces.length, (fIdx + 1) / faces.length],
      phaseRange: [0, 1],
    };
  });

  return { curves, patches, parts };
}

/** Build a closed box cage whose quads face strictly outward (+X front, +Y top, +Z right). */
function boxQuads(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
): {
  readonly vertices: AutoMovieVector3Tuple[];
  readonly faces: [number, number, number, number][];
} {
  const vertices: AutoMovieVector3Tuple[] = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y0, z1],
    [x0, y0, z1],
    [x0, y1, z0],
    [x1, y1, z0],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  const faces: [number, number, number, number][] = [
    [0, 1, 2, 3],
    [4, 7, 6, 5],
    [1, 5, 6, 2],
    [0, 3, 7, 4],
    [0, 4, 5, 1],
    [3, 2, 6, 7],
  ];
  return { vertices, faces };
}

/**
 * Construct all four canonical #9075 Human junction fixtures from measured section laws.
 * Default options preserve every original negative and positive control intact; passing
 * `layoutMode: "multi-ring-curved"` builds curved G1 ribbons and multi-ring limit-projected
 * cages on the same curved anatomical generating law.
 */
export function buildHumanJunctionFixtures(
  kind: HumanJunctionKind,
  variant: HumanJunctionBuildVariant,
  options?: {
    readonly limbArcSamples?: number;
    readonly limbCreaseMidSpan?: boolean;
    readonly constrainDigitCap?: boolean;
    readonly layoutMode?: "legacy-box" | "multi-ring-curved";
  },
): IHumanJunctionFixture {
  const layoutMode: "legacy-box" | "multi-ring-curved" = options?.layoutMode ?? "legacy-box";
  if (kind === "limbSpan") {
    return buildLimbSpanFixture(
      variant,
      options?.limbArcSamples ?? 9,
      options?.limbCreaseMidSpan ?? variant === "changedOpening",
    );
  }
  if (kind === "shoulderTrunk") return buildShoulderTrunkFixture(variant, layoutMode);
  if (kind === "digitWeb") {
    return buildDigitWebFixture(variant, options?.constrainDigitCap ?? false, layoutMode);
  }
  return buildFacialApertureFixture(variant, layoutMode);
}

function buildLimbSpanFixture(
  variant: HumanJunctionBuildVariant,
  arcSamples: number,
  creaseMidSpan: boolean,
): IHumanJunctionFixture {
  const scale: number = variant === "thin" ? 0.8 : variant === "broad" ? 1.25 : 1.0;
  const halfLen: number = 0.08;
  const radiusAt = (y: number): readonly [number, number] => {
    const t: number = (y + halfLen) / (2 * halfLen);
    const r: number = scale * (0.026 - 0.006 * t + 0.003 * AutoMovieGeometryMath.sin(Math.PI * t));
    return [r * 0.92, r * 1.08];
  };
  const radiusSlopeAt = (y: number): readonly [number, number] => {
    const t: number = (y + halfLen) / (2 * halfLen);
    const drDy: number =
      (scale * (-0.006 + 0.003 * Math.PI * AutoMovieGeometryMath.cos(Math.PI * t))) / (2 * halfLen);
    return [drDy * 0.92, drDy * 1.08];
  };
  const stations: readonly number[] = [-0.08, -0.04, 0, 0.04, 0.08];
  const limbSketch: IHumanSkinSketch = makeEllipticalLoft(
    stations,
    radiusAt,
    "y",
    [0, 0, 0],
    2.5,
    scale * 26,
    16,
  );

  const owners: number[] = [];
  const charts: [number, number][] = [];
  const angles: readonly number[] = [
    Math.PI / 4,
    (3 * Math.PI) / 4,
    (5 * Math.PI) / 4,
    (7 * Math.PI) / 4,
  ];
  const targets: AutoMovieVector3Tuple[] = [];
  for (let sIdx: number = 0; sIdx < stations.length; ++sIdx) {
    const y: number = stations[sIdx]!;
    const [rx, rz] = radiusAt(y);
    for (let k: number = 0; k < 4; ++k) {
      const a: number = angles[k]!;
      targets.push([rx * AutoMovieGeometryMath.cos(a), y, rz * AutoMovieGeometryMath.sin(a)]);
      owners.push(0);
      charts.push([sIdx / (stations.length - 1), k / 4]);
    }
  }
  const faces: [number, number, number, number][] = [[0, 1, 2, 3]];
  for (let s: number = 0; s < stations.length - 1; ++s) {
    const r0: number = 4 * s;
    const r1: number = 4 * (s + 1);
    for (let k: number = 0; k < 4; ++k) {
      const kn: number = (k + 1) % 4;
      faces.push([r0 + k, r1 + k, r1 + kn, r0 + kn]);
    }
  }
  const topBase: number = 4 * (stations.length - 1);
  faces.push([topBase, topBase + 3, topBase + 2, topBase + 1]);

  const creases: [number, number][] = [
    [8, 9],
    [9, 10],
    [10, 11],
    [11, 8],
  ];

  const directPatch = buildEllipticalCylinderHermitePatches(
    stations,
    radiusAt,
    radiusSlopeAt,
    arcSamples,
    5,
    creaseMidSpan ? 2 : undefined,
  );

  const exactDistance = (pt: AutoMovieVector3Tuple): number => {
    const yClamped: number = Math.max(-halfLen, Math.min(halfLen, pt[1]));
    const [rx, rz] = radiusAt(yClamped);
    const radial: number = AutoMovieGeometryMath.hypot(pt[0] / rx, pt[2] / rz);
    const meanR: number = 0.5 * (rx + rz);
    const dRadial: number = (radial - 1) * meanR;
    const dCap: number = Math.abs(pt[1]) - halfLen;
    return Math.max(dRadial, dCap);
  };

  const heldOutProbes = [-0.055, -0.015, 0.02, 0.06].flatMap((y) => {
    const [rx, rz] = radiusAt(y);
    return [0, Math.PI / 3, Math.PI, (4 * Math.PI) / 3].map((a) => ({
      point: [
        rx * AutoMovieGeometryMath.cos(a),
        y,
        rz * AutoMovieGeometryMath.sin(a),
      ] as AutoMovieVector3Tuple,
      exactSignedDistance: exactDistance,
    }));
  });

  return {
    kind: "limbSpan",
    variant,
    assembly: "limb",
    sketches: { limb: limbSketch },
    directPatch,
    subdivisionCage: {
      vertices: targets,
      faces,
      parts: ["limb"],
      owners,
      charts,
      creases: creaseMidSpan ? creases : [],
      targets,
      levels: 2,
      maxIterations: 35,
      tolerance: 5e-5,
    },
    stageSpec: {
      expectClosed: true,
      checkSelfIntersections: true,
      expectedEuler: 2,
      parts: [{ feature: "limb", side: "midline", probe: [0, 0, 0], radius: 0.05, minTriangles: 8 }],
    },
    heldOutProbes,
  };
}

/** Build a closed 4-quadrant elliptical cylinder patch network with exact tapered G1 tangents. */
function buildEllipticalCylinderHermitePatches(
  stations: readonly number[],
  radiusAt: (y: number) => readonly [number, number],
  radiusSlopeAt: (y: number) => readonly [number, number],
  arcSamples: number,
  spanSamples: number,
  creaseStationIdx?: number,
): AutoMovieGeometryHermitePatch.IInput {
  const curves: AutoMovieGeometryHermitePatch.ICurve[] = [];
  const patches: AutoMovieGeometryHermitePatch.IPatch[] = [];
  const quarterAngles: readonly number[] = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 2 * Math.PI];

  const ringArc: number[][] = [];
  for (let s: number = 0; s < stations.length; ++s) {
    const y: number = stations[s]!;
    const [rx, rz] = radiusAt(y);
    const [drxDy, drzDy] = radiusSlopeAt(y);
    const dy: number = s + 1 < stations.length ? stations[s + 1]! - y : y - stations[s - 1]!;
    const row: number[] = [];
    for (let q: number = 0; q < 4; ++q) {
      const a0: number = quarterAngles[q]!;
      const a1: number = quarterAngles[q + 1]!;
      const positions: AutoMovieVector3Tuple[] = [];
      const tangents: AutoMovieVector3Tuple[] = [];
      for (let i: number = 0; i < arcSamples; ++i) {
        const a: number = a0 + ((a1 - a0) * i) / (arcSamples - 1);
        const ca: number = AutoMovieGeometryMath.cos(a);
        const sa: number = AutoMovieGeometryMath.sin(a);
        positions.push([rx * ca, y, rz * sa]);
        tangents.push([drxDy * ca * dy, dy, drzDy * sa * dy]);
      }
      row.push(
        curves.push({
          positions,
          tangents,
          crease: s === 0 || s === stations.length - 1 || s === creaseStationIdx,
        }) - 1,
      );
    }
    ringArc.push(row);
  }

  const meridian: number[][] = [];
  for (let s: number = 0; s < stations.length - 1; ++s) {
    const y0: number = stations[s]!;
    const y1: number = stations[s + 1]!;
    const row: number[] = [];
    for (let q: number = 0; q < 4; ++q) {
      const a: number = quarterAngles[q]!;
      const ca: number = AutoMovieGeometryMath.cos(a);
      const sa: number = AutoMovieGeometryMath.sin(a);
      const positions: AutoMovieVector3Tuple[] = [];
      const tangents: AutoMovieVector3Tuple[] = [];
      for (let j: number = 0; j < spanSamples; ++j) {
        const y: number = y0 + ((y1 - y0) * j) / (spanSamples - 1);
        const [rx, rz] = radiusAt(y);
        positions.push([rx * ca, y, rz * sa]);
        tangents.push([-rx * sa * (Math.PI / 2), 0, rz * ca * (Math.PI / 2)]);
      }
      row.push(curves.push({ positions, tangents }) - 1);
    }
    meridian.push(row);
  }

  for (let s: number = 0; s < stations.length - 1; ++s) {
    for (let q: number = 0; q < 4; ++q) {
      const qn: number = (q + 1) % 4;
      patches.push({
        owner: 0,
        south: { curve: ringArc[s]![q]! },
        north: { curve: ringArc[s + 1]![q]! },
        west: { curve: meridian[s]![q]! },
        east: { curve: meridian[s]![qn]! },
        stationRange: [s / (stations.length - 1), (s + 1) / (stations.length - 1)],
        phaseRange: [q / 4, (q + 1) / 4],
        flipWinding: true,
      });
    }
  }

  patches.push({
    owner: 0,
    south: { curve: ringArc[0]![0]! },
    east: { curve: ringArc[0]![1]! },
    north: { curve: ringArc[0]![2]!, reverse: true },
    west: { curve: ringArc[0]![3]!, reverse: true },
    stationRange: [0, 0],
    phaseRange: [0, 1],
    flipWinding: false,
  });

  const last: number = stations.length - 1;
  patches.push({
    owner: 0,
    south: { curve: ringArc[last]![0]! },
    east: { curve: ringArc[last]![1]! },
    north: { curve: ringArc[last]![2]!, reverse: true },
    west: { curve: ringArc[last]![3]!, reverse: true },
    stationRange: [1, 1],
    phaseRange: [0, 1],
    flipWinding: true,
  });

  return { curves, patches, parts: ["limb"] };
}

function buildShoulderTrunkFixture(
  variant: HumanJunctionBuildVariant,
  layoutMode: "legacy-box" | "multi-ring-curved",
): IHumanJunctionFixture {
  const scale: number = variant === "thin" ? 0.82 : variant === "broad" ? 1.22 : 1.0;
  const trunkDepthX: number = 0.032 * scale;
  const trunkHalfZ: number = 0.048 * scale;
  const trunkBotY: number = -0.075;
  const trunkTopY: number = variant === "shortNeck" ? 0.042 : 0.068;
  const shoulderY0: number = -0.016;
  const shoulderY1: number = 0.018;
  const armLenL: number = 0.062;
  const armLenR: number = variant === "asymmetric" ? 0.048 : 0.062;
  const armRadL: number = 0.017 * scale;
  const armRadR: number = (variant === "asymmetric" ? 0.0135 : 0.017) * scale;
  const grazingDrop: number = variant === "grazingContact" ? -0.026 : 0;

  const trunkSketch: IHumanSkinSketch = makeEllipticalLoft(
    [trunkBotY, -0.03, 0, 0.03, trunkTopY],
    () => [trunkDepthX, trunkHalfZ],
    "y",
    [0, 0, 0],
    3.5,
    1000 * trunkHalfZ,
    16,
  );
  const makeArmSketch = (signZ: -1 | 1, len: number, rad: number, yDrop: number): IHumanSkinSketch => {
    const startZ: number = signZ * (trunkHalfZ - 0.018);
    const endZ: number = signZ * (trunkHalfZ + len);
    const zs: number[] = [0, 0.25, 0.5, 0.75, 1].map((t) => startZ + t * (endZ - startZ));
    if (signZ < 0) zs.reverse();
    return makeEllipticalLoft(zs, () => [rad, rad], "z", [0, yDrop, 0], 3.0, 1000 * rad, 16);
  };
  const armLeft: IHumanSkinSketch = makeArmSketch(-1, armLenL, armRadL, 0);
  const armRight: IHumanSkinSketch = makeArmSketch(1, armLenR, armRadR, grazingDrop);
  const assembly: IHumanSkinNode = {
    type: "union",
    radius: { share: 0.2298, of: ["arm"] },
    children: ["trunk", { type: "pair", radius: 0, child: "arm" }],
  };
  const sketches: Readonly<Record<string, IHumanSkinSketch>> =
    variant === "asymmetric" || variant === "grazingContact"
      ? {
          trunk: trunkSketch,
          arm: armLeft,
          "arm.right": {
            ...armRight,
            start: [-armRight.start![0], armRight.start![1], armRight.start![2]],
            end: [-armRight.end![0], armRight.end![1], armRight.end![2]],
            rows: armRight.rows.map((row) =>
              row.map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
            ),
          },
        }
      : { trunk: trunkSketch, arm: armLeft };

  const curved: boolean = layoutMode === "multi-ring-curved";
  const cScale: number = curved ? Math.SQRT1_2 : 1.0;
  const ys: readonly number[] = [trunkBotY, shoulderY0, shoulderY1, trunkTopY];
  const vertices: AutoMovieVector3Tuple[] = [];
  const owners: number[] = [];
  const charts: [number, number][] = [];
  for (let r: number = 0; r < 4; ++r) {
    const y: number = ys[r]!;
    const rx: number = trunkDepthX * cScale;
    const rz: number = trunkHalfZ * (curved ? 0.92 : 1.0);
    const ring: readonly AutoMovieVector3Tuple[] = [
      [-rx, y, -rz],
      [rx, y, -rz],
      [rx, y, rz],
      [-rx, y, rz],
    ];
    for (let k: number = 0; k < 4; ++k) {
      vertices.push(ring[k]!);
      owners.push(0);
      charts.push([r / 3, k / 4]);
    }
  }
  const leftEndZ: number = -(trunkHalfZ + armLenL);
  const rightEndZ: number = trunkHalfZ + armLenR;
  const armFractions: readonly number[] = curved ? [0.25, 0.5, 0.75, 1.0] : [1.0];
  const leftRings: number[][] = [[4, 8, 9, 5]];
  const trunkZEdge: number = trunkHalfZ * (curved ? 0.92 : 1.0);
  for (let r: number = 0; r < armFractions.length; ++r) {
    const t: number = armFractions[r]!;
    const z: number = -(trunkZEdge + t * (trunkHalfZ + armLenL - trunkZEdge));
    const rad: number = armRadL * cScale;
    const base: number = vertices.length;
    vertices.push(
      [-rad, -rad, z],
      [-rad, rad, z],
      [rad, rad, z],
      [rad, -rad, z],
    );
    for (let k: number = 0; k < 4; ++k) {
      owners.push(1);
      charts.push([t, k / 4]);
    }
    leftRings.push([base, base + 1, base + 2, base + 3]);
  }

  const rightRings: number[][] = [[7, 6, 10, 11]];
  for (let r: number = 0; r < armFractions.length; ++r) {
    const t: number = armFractions[r]!;
    const z: number = trunkZEdge + t * (trunkHalfZ + armLenR - trunkZEdge);
    const rad: number = armRadR * cScale;
    const yOff: number = t * grazingDrop;
    const base: number = vertices.length;
    vertices.push(
      [-rad, -rad + yOff, z],
      [rad, -rad + yOff, z],
      [rad, rad + yOff, z],
      [-rad, rad + yOff, z],
    );
    for (let k: number = 0; k < 4; ++k) {
      owners.push(2);
      charts.push([t, k / 4]);
    }
    rightRings.push([base, base + 1, base + 2, base + 3]);
  }

  const faces: [number, number, number, number][] = [];
  const faceOwners: number[] = [];
  const pushFace = (q: [number, number, number, number], owner: number): void => {
    faces.push(q);
    faceOwners.push(owner);
  };
  pushFace([0, 1, 2, 3], 0);
  pushFace([12, 15, 14, 13], 0);
  for (let band: number = 0; band < 3; ++band) {
    const b: number = 4 * band;
    pushFace([b + 1, b + 5, b + 6, b + 2], 0);
    pushFace([b + 0, b + 3, b + 7, b + 4], 0);
    if (band !== 1) {
      pushFace([b + 0, b + 4, b + 5, b + 1], 0);
      pushFace([b + 3, b + 2, b + 6, b + 7], 0);
    }
  }
  for (let s: number = 0; s < leftRings.length - 1; ++s) {
    const r0 = leftRings[s]!;
    const r1 = leftRings[s + 1]!;
    for (let k: number = 0; k < 4; ++k) {
      const kn: number = (k + 1) % 4;
      pushFace([r0[k]!, r0[kn]!, r1[kn]!, r1[k]!], 1);
    }
  }
  const lTip = leftRings[leftRings.length - 1]!;
  pushFace([lTip[0]!, lTip[1]!, lTip[2]!, lTip[3]!], 1);

  for (let s: number = 0; s < rightRings.length - 1; ++s) {
    const r0 = rightRings[s]!;
    const r1 = rightRings[s + 1]!;
    for (let k: number = 0; k < 4; ++k) {
      const kn: number = (k + 1) % 4;
      pushFace([r0[k]!, r0[kn]!, r1[kn]!, r1[k]!], 2);
    }
  }
  const rTip = rightRings[rightRings.length - 1]!;
  pushFace([rTip[0]!, rTip[1]!, rTip[2]!, rTip[3]!], 2);

  const parts: readonly string[] = ["trunk", "arm", "arm.right"];
  const directPatch = buildPatchesFromQuadCage(vertices, faces, faceOwners, parts, 5);

  const exactDistance = (pt: AutoMovieVector3Tuple): number => {
    const dTrunk: number = Math.max(
      AutoMovieGeometryMath.hypot(pt[0] / trunkDepthX, pt[2] / trunkHalfZ) *
        0.5 *
        (trunkDepthX + trunkHalfZ) -
        0.5 * (trunkDepthX + trunkHalfZ),
      Math.max(trunkBotY - pt[1], pt[1] - trunkTopY),
    );
    const zL: number = Math.max(leftEndZ, Math.min(0, pt[2]));
    const dArmL: number = AutoMovieGeometryMath.hypot(pt[0], pt[1], pt[2] - zL) - armRadL;
    const zR: number = Math.max(0, Math.min(rightEndZ, pt[2]));
    const dArmR: number =
      AutoMovieGeometryMath.hypot(pt[0], pt[1] - grazingDrop, pt[2] - zR) - armRadR;
    return Math.min(dTrunk, dArmL, dArmR);
  };

  const midArmL: number = -(trunkHalfZ + 0.5 * armLenL);
  const midArmR: number = trunkHalfZ + 0.5 * armLenR;
  const heldOutProbes = [
    [trunkDepthX, 0, 0],
    [-trunkDepthX, 0, 0],
    [0, armRadL, midArmL],
    [armRadL, 0, midArmL],
    [0, grazingDrop + armRadR, midArmR],
    [armRadR, grazingDrop, midArmR],
  ].map((p) => ({
    point: p as AutoMovieVector3Tuple,
    exactSignedDistance: exactDistance,
  }));

  const interiorControls = [
    {
      label: "leftArmCenterline",
      point: [0, 0, midArmL] as AutoMovieVector3Tuple,
      exactSignedDistance: exactDistance,
      minClearanceMm: 0.5 * 1000 * armRadL,
    },
    {
      label: "rightArmCenterline",
      point: [0, grazingDrop, midArmR] as AutoMovieVector3Tuple,
      exactSignedDistance: exactDistance,
      minClearanceMm: 0.5 * 1000 * armRadR,
    },
  ];

  return {
    kind: "shoulderTrunk",
    variant,
    assembly,
    sketches,
    directPatch,
    ...(variant === "grazingContact" && {
      fallbackTrigger: {
        reason: "right arm inferior wall enters flank fold-and-smoothing influence",
        mode: "whole-control" as const,
        supportBoxM: [
          -trunkDepthX - 0.015,
          trunkBotY,
          0,
          trunkDepthX + 0.015,
          shoulderY1 + 0.015,
          rightEndZ + 0.01,
        ],
      },
    }),
    subdivisionCage: {
      vertices,
      faces,
      parts,
      owners,
      faceOwners,
      charts,
      targets: vertices,
      levels: 2,
      maxIterations: 35,
      tolerance: 1e-4,
      ...(curved && { projectToLimit: true }),
    },
    stageSpec: {
      expectClosed: true,
      checkSelfIntersections: true,
      expectedEuler: 2,
      parts: [
        { feature: "trunk", side: "midline", probe: [0, 0, 0], radius: 0.06, minTriangles: 8 },
        // Preserves original 30 mm probe radius across all anthropometric builds.
        {
          feature: "leftArm",
          side: "left",
          probe: [0, 0, leftEndZ + 0.015],
          radius: 0.03,
          minTriangles: 4,
          requireSideMatch: true,
        },
        {
          feature: "rightArm",
          side: "right",
          probe: [0, grazingDrop, rightEndZ - 0.015],
          radius: 0.03,
          minTriangles: 4,
          requireSideMatch: true,
        },
      ],
    },
    heldOutProbes,
    interiorControls,
    ...(variant === "asymmetric" && {
      unchangedRegionBoxM: [-0.1, -0.1, -0.2, 0.1, 0.1, -0.005],
    }),
  };
}

function buildDigitWebFixture(
  variant: HumanJunctionBuildVariant,
  constrainDigitCap: boolean,
  layoutMode: "legacy-box" | "multi-ring-curved",
): IHumanJunctionFixture {
  const scale: number = variant === "thin" ? 0.85 : variant === "broad" ? 1.2 : 1.0;
  const digitRad: number = 0.007 * scale;
  const gap: number = variant === "grazingContact" ? 0.0004 : 0.0021;
  const centerZ: number = digitRad + gap / 2;
  const baseBackX: number = -0.024;
  const webX: number = 0.004;
  const tipX: number = 0.036;
  const digitLenR: number = variant === "asymmetric" ? 0.028 : tipX;

  const digitStations = (endX: number): readonly number[] => {
    if (!constrainDigitCap) return [-0.006, 0.006, 0.018, endX];
    // Constrain natural cubic shaft/cap transition on the same cylinder law without moving gap.
    const raw: readonly number[] = [
      -0.006,
      0.002,
      0.01,
      0.018,
      0.022,
      0.026,
      0.03,
      endX - 0.002,
      endX,
    ];
    const out: number[] = [];
    for (const s of raw) {
      if (s <= endX && (out.length === 0 || s > out[out.length - 1]! + 1e-4)) out.push(s);
    }
    if (out[out.length - 1]! < endX - 1e-6) out.push(endX);
    return out;
  };

  const baseSketch: IHumanSkinSketch = makeEllipticalLoft(
    [baseBackX, -0.01, webX],
    () => [centerZ + digitRad, digitRad * 1.15],
    "x",
    [0, 0, 0],
    1.2,
    1000 * (centerZ + digitRad),
    16,
  );
  const digitASketch: IHumanSkinSketch = makeEllipticalLoft(
    digitStations(tipX),
    () => [digitRad, digitRad],
    "x",
    [0, 0, -centerZ],
    0.7,
    1000 * digitRad,
    16,
  );
  const digitBSketch: IHumanSkinSketch = makeEllipticalLoft(
    digitStations(digitLenR),
    () => [digitRad, digitRad],
    "x",
    [0, 0, centerZ],
    0.7,
    1000 * digitRad,
    16,
  );
  const assembly: IHumanSkinNode = {
    type: "union",
    radius: { share: 0.35, of: ["digitA", "digitB"] },
    children: ["base", "digitA", "digitB"],
  };

  const curved: boolean = layoutMode === "multi-ring-curved";
  const rCorner: number = curved ? digitRad * Math.SQRT1_2 : digitRad;
  const zs: readonly number[] = [
    -centerZ - rCorner,
    -centerZ + rCorner,
    centerZ - rCorner,
    centerZ + rCorner,
  ];
  const y0: number = -rCorner;
  const y1: number = rCorner;
  const vertices: AutoMovieVector3Tuple[] = [];
  const owners: number[] = [];
  const charts: [number, number][] = [];
  const vAt = (x: number, y: number, z: number, owner: number, st: number, ph: number): number => {
    const id: number = vertices.length;
    vertices.push([x, y, z]);
    owners.push(owner);
    charts.push([st, ph]);
    return id;
  };
  const baseId: number[][][] = [0, 1].map((ix) =>
    [0, 1].map((iy) =>
      [0, 1, 2, 3].map((iz) =>
        vAt(ix === 0 ? baseBackX : webX, iy === 0 ? y0 : y1, zs[iz]!, 0, ix * 0.5, iz / 3),
      ),
    ),
  );

  const axialRingsFor = (endX: number): readonly number[] => {
    if (!curved) return [endX];
    const raw: readonly number[] = [0.008, 0.013, 0.018, 0.024, 0.03, endX - 0.002, endX];
    const out: number[] = [];
    for (const x of raw) {
      if (x > webX + 1e-4 && x <= endX && (out.length === 0 || x > out[out.length - 1]! + 1e-4)) {
        out.push(x);
      }
    }
    if (out.length === 0 || out[out.length - 1]! < endX - 1e-6) out.push(endX);
    return out;
  };

  const ringsA: number[][][] = [
    [
      [baseId[1]![0]![0]!, baseId[1]![0]![1]!],
      [baseId[1]![1]![0]!, baseId[1]![1]![1]!],
    ],
  ];
  const xsA: readonly number[] = axialRingsFor(tipX);
  for (let r: number = 0; r < xsA.length; ++r) {
    const x: number = xsA[r]!;
    const st: number = 0.5 + (0.5 * (r + 1)) / xsA.length;
    ringsA.push(
      [0, 1].map((iy) => [0, 1].map((iz) => vAt(x, iy === 0 ? y0 : y1, zs[iz]!, 1, st, iz))),
    );
  }

  const ringsB: number[][][] = [
    [
      [baseId[1]![0]![2]!, baseId[1]![0]![3]!],
      [baseId[1]![1]![2]!, baseId[1]![1]![3]!],
    ],
  ];
  const xsB: readonly number[] = axialRingsFor(digitLenR);
  for (let r: number = 0; r < xsB.length; ++r) {
    const x: number = xsB[r]!;
    const st: number = 0.5 + (0.5 * (r + 1)) / xsB.length;
    ringsB.push(
      [0, 1].map((iy) => [0, 1].map((iz) => vAt(x, iy === 0 ? y0 : y1, zs[iz + 2]!, 2, st, iz))),
    );
  }

  const faces: [number, number, number, number][] = [];
  const faceOwners: number[] = [];
  const pushFace = (q: [number, number, number, number], owner: number): void => {
    faces.push(q);
    faceOwners.push(owner);
  };
  for (let col: number = 0; col < 3; ++col) {
    const b00: number = baseId[0]![0]![col]!;
    const b01: number = baseId[0]![0]![col + 1]!;
    const b10: number = baseId[0]![1]![col]!;
    const b11: number = baseId[0]![1]![col + 1]!;
    const f00: number = baseId[1]![0]![col]!;
    const f01: number = baseId[1]![0]![col + 1]!;
    const f10: number = baseId[1]![1]![col]!;
    const f11: number = baseId[1]![1]![col + 1]!;
    pushFace([b00, f00, f01, b01], 0);
    pushFace([b10, b11, f11, f10], 0);
    pushFace([b00, b01, b11, b10], 0);
    if (col === 1) pushFace([f00, f10, f11, f01], 0);
  }
  pushFace([baseId[0]![0]![0]!, baseId[0]![1]![0]!, baseId[1]![1]![0]!, baseId[1]![0]![0]!], 0);
  pushFace([baseId[0]![0]![3]!, baseId[1]![0]![3]!, baseId[1]![1]![3]!, baseId[0]![1]![3]!], 0);

  for (let s: number = 0; s < ringsA.length - 1; ++s) {
    const c0 = ringsA[s]!;
    const c1 = ringsA[s + 1]!;
    pushFace([c0[0]![0]!, c1[0]![0]!, c1[0]![1]!, c0[0]![1]!], 1);
    pushFace([c0[1]![0]!, c0[1]![1]!, c1[1]![1]!, c1[1]![0]!], 1);
    pushFace([c0[0]![0]!, c0[1]![0]!, c1[1]![0]!, c1[0]![0]!], 1);
    pushFace([c0[0]![1]!, c1[0]![1]!, c1[1]![1]!, c0[1]![1]!], 1);
  }
  const tipA = ringsA[ringsA.length - 1]!;
  pushFace([tipA[0]![0]!, tipA[1]![0]!, tipA[1]![1]!, tipA[0]![1]!], 1);

  for (let s: number = 0; s < ringsB.length - 1; ++s) {
    const c0 = ringsB[s]!;
    const c1 = ringsB[s + 1]!;
    pushFace([c0[0]![0]!, c1[0]![0]!, c1[0]![1]!, c0[0]![1]!], 2);
    pushFace([c0[1]![0]!, c0[1]![1]!, c1[1]![1]!, c1[1]![0]!], 2);
    pushFace([c0[0]![0]!, c0[1]![0]!, c1[1]![0]!, c1[0]![0]!], 2);
    pushFace([c0[0]![1]!, c1[0]![1]!, c1[1]![1]!, c0[1]![1]!], 2);
  }
  const tipB = ringsB[ringsB.length - 1]!;
  pushFace([tipB[0]![0]!, tipB[1]![0]!, tipB[1]![1]!, tipB[0]![1]!], 2);

  const webRootCreases: [number, number][] = curved
    ? [
        [baseId[1]![0]![0]!, baseId[1]![0]![1]!],
        [baseId[1]![0]![1]!, baseId[1]![1]![1]!],
        [baseId[1]![1]![1]!, baseId[1]![1]![0]!],
        [baseId[1]![1]![0]!, baseId[1]![0]![0]!],
        [baseId[1]![0]![2]!, baseId[1]![0]![3]!],
        [baseId[1]![0]![3]!, baseId[1]![1]![3]!],
        [baseId[1]![1]![3]!, baseId[1]![1]![2]!],
        [baseId[1]![1]![2]!, baseId[1]![0]![2]!],
        // Crease the flat tip cap rims so valence-3 tip corners keep the same 1D cubic ring stencil
        // as the shaft instead of inflating 2x and bulging into the adjacent digit.
        [tipA[0]![0]!, tipA[0]![1]!],
        [tipA[0]![1]!, tipA[1]![1]!],
        [tipA[1]![1]!, tipA[1]![0]!],
        [tipA[1]![0]!, tipA[0]![0]!],
        [tipB[0]![0]!, tipB[0]![1]!],
        [tipB[0]![1]!, tipB[1]![1]!],
        [tipB[1]![1]!, tipB[1]![0]!],
        [tipB[1]![0]!, tipB[0]![0]!],
      ]
    : [];

  const parts: readonly string[] = ["base", "digitA", "digitB"];
  const directPatch = curved
    ? buildCurvedDigitWebHermitePatches(
        vertices,
        faces,
        faceOwners,
        parts,
        ringsA,
        ringsB,
        digitRad,
        centerZ,
      )
    : buildPatchesFromQuadCage(vertices, faces, faceOwners, parts, 4);

  const exactDistance = (pt: AutoMovieVector3Tuple): number => {
    const dA: number = Math.max(
      AutoMovieGeometryMath.hypot(pt[1], pt[2] + centerZ) - digitRad,
      webX - pt[0],
      pt[0] - tipX,
    );
    const dB: number = Math.max(
      AutoMovieGeometryMath.hypot(pt[1], pt[2] - centerZ) - digitRad,
      webX - pt[0],
      pt[0] - digitLenR,
    );
    const dBase: number = Math.max(
      baseBackX - pt[0],
      pt[0] - webX,
      Math.abs(pt[1]) - digitRad,
      Math.abs(pt[2]) - (centerZ + digitRad),
    );
    return Math.min(dBase, dA, dB);
  };

  const probeXs: readonly number[] = [0.018, 0.02, 0.023, 0.028, 0.03, 0.034, 0.036];
  const heldOutProbes: {
    readonly point: AutoMovieVector3Tuple;
    readonly exactSignedDistance: (point: AutoMovieVector3Tuple) => number;
  }[] = [];
  for (const px of probeXs) {
    if (px <= tipX) {
      heldOutProbes.push(
        { point: [px, digitRad, -centerZ], exactSignedDistance: exactDistance },
        { point: [px, 0, -gap / 2], exactSignedDistance: exactDistance },
      );
    }
    if (px <= digitLenR) {
      heldOutProbes.push(
        { point: [px, digitRad, centerZ], exactSignedDistance: exactDistance },
        { point: [px, 0, gap / 2], exactSignedDistance: exactDistance },
      );
    }
  }
  heldOutProbes.push(
    { point: [tipX, 0, -centerZ], exactSignedDistance: exactDistance },
    { point: [digitLenR, 0, centerZ], exactSignedDistance: exactDistance },
  );

  return {
    kind: "digitWeb",
    variant,
    assembly,
    sketches: { base: baseSketch, digitA: digitASketch, digitB: digitBSketch },
    directPatch,
    ...(!curved &&
      variant === "grazingContact" && {
        fallbackTrigger: {
          reason: "facing digit margins fall below 3-cell separation limit",
          mode: "whole-control" as const,
          supportBoxM: [webX, -digitRad, -gap, tipX, digitRad, gap],
        },
      }),
    subdivisionCage: {
      vertices,
      faces,
      parts,
      owners,
      faceOwners,
      charts,
      ...(curved && { creases: webRootCreases, projectToLimit: true }),
      targets: vertices,
      levels: 2,
      maxIterations: 35,
      tolerance: 5e-5,
    },
    stageSpec: {
      expectClosed: true,
      checkSelfIntersections: true,
      expectedEuler: 2,
      parts: [
        {
          feature: "digitA",
          side: "left",
          owner: "digitA",
          requireSideMatch: true,
          probe: [0.024, 0, -centerZ],
          radius: 0.012,
          minTriangles: 4,
        },
        {
          feature: "digitB",
          side: "right",
          owner: "digitB",
          requireSideMatch: true,
          probe: [0.022, 0, centerZ],
          radius: 0.012,
          minTriangles: 4,
        },
      ],
    },
    heldOutProbes,
    independentContactPairs: [
      {
        ownerA: 1,
        ownerB: 2,
        minGapMm: 1000 * gap,
        dividingPlaneZ: 0,
        distalFromX: webX + 0.006,
        expectedEuler: 2,
      },
    ],
    ...(variant === "asymmetric" && {
      unchangedRegionBoxM: [-0.03, -0.02, -0.03, 0.04, 0.02, -0.0001],
    }),
  };
}

/**
 * Build curved G1 circular-arc Hermite patches over the multi-ring digitWeb topology
 * so facing medial walls match the exact circular cylinder law and keep independent separation.
 */
function buildCurvedDigitWebHermitePatches(
  vertices: readonly AutoMovieVector3Tuple[],
  faces: readonly (readonly [number, number, number, number])[],
  faceOwners: readonly number[],
  parts: readonly string[],
  ringsA: readonly (readonly (readonly number[])[])[],
  ringsB: readonly (readonly (readonly number[])[])[],
  digitRad: number,
  centerZ: number,
): AutoMovieGeometryHermitePatch.IInput {
  const samples: number = 5;
  const edgeKey = (a: number, b: number): string => (a < b ? `${a}:${b}` : `${b}:${a}`);
  // Map every ring perimeter edge to its exact circular quarter-arc generator.
  const arcSpecs: Map<
    string,
    { readonly x: number; readonly cz: number; readonly a0: number; readonly a1: number; readonly lo: number }
  > = new Map();
  const registerRingArcs = (ring: readonly (readonly number[])[], cz: number): void => {
    const v00: number = ring[0]![0]!;
    const v01: number = ring[0]![1]!;
    const v11: number = ring[1]![1]!;
    const v10: number = ring[1]![0]!;
    const x: number = vertices[v00]![0];
    // Angle convention: y = r*sin(a), z = cz + r*cos(a).
    const segs: readonly (readonly [number, number, number, number])[] = [
      [v00, v01, (-3 * Math.PI) / 4, -Math.PI / 4],
      [v01, v11, -Math.PI / 4, Math.PI / 4],
      [v11, v10, Math.PI / 4, (3 * Math.PI) / 4],
      [v10, v00, (3 * Math.PI) / 4, (5 * Math.PI) / 4],
    ];
    for (const [u, w, aStart, aEnd] of segs) {
      const lo: number = u < w ? u : w;
      arcSpecs.set(edgeKey(u, w), {
        x,
        cz,
        a0: u < w ? aStart : aEnd,
        a1: u < w ? aEnd : aStart,
        lo,
      });
    }
  };
  for (const ring of ringsA) registerRingArcs(ring, -centerZ);
  for (const ring of ringsB) registerRingArcs(ring, centerZ);

  const curveMap: Map<string, number> = new Map();
  const curves: AutoMovieGeometryHermitePatch.ICurve[] = [];
  const getSide = (a: number, b: number): AutoMovieGeometryHermitePatch.ISide => {
    const key: string = edgeKey(a, b);
    const existing: number | undefined = curveMap.get(key);
    if (existing !== undefined) return { curve: existing, reverse: a > b };
    const spec = arcSpecs.get(key);
    const idx: number = curves.length;
    if (spec !== undefined) {
      const positions: AutoMovieVector3Tuple[] = Array.from({ length: samples }, (_, i) => {
        const ang: number = spec.a0 + ((spec.a1 - spec.a0) * i) / (samples - 1);
        return [
          spec.x,
          digitRad * AutoMovieGeometryMath.sin(ang),
          spec.cz + digitRad * AutoMovieGeometryMath.cos(ang),
        ];
      });
      curves.push({ positions });
    } else {
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      curves.push(sampleSegment(vertices[lo]!, vertices[hi]!, samples));
    }
    curveMap.set(key, idx);
    return { curve: idx, reverse: a > b };
  };

  const patches: AutoMovieGeometryHermitePatch.IPatch[] = faces.map((face, fIdx) => {
    const [a, b, c, d] = face;
    return {
      owner: faceOwners[fIdx]!,
      south: getSide(a, b),
      north: getSide(d, c),
      west: getSide(a, d),
      east: getSide(b, c),
      stationRange: [fIdx / faces.length, (fIdx + 1) / faces.length],
      phaseRange: [0, 1],
    };
  });
  return { curves, patches, parts };
}

function buildFacialApertureFixture(
  variant: HumanJunctionBuildVariant,
  layoutMode: "legacy-box" | "multi-ring-curved",
): IHumanJunctionFixture {
  const scale: number = variant === "thin" ? 0.85 : variant === "broad" ? 1.2 : 1.0;
  const outerY: number = 0.022 * scale;
  const outerZ: number = 0.026 * scale;
  const backX: number = -0.014;
  const frontX: number = 0.012;
  const rimShiftY: number = variant === "changedOpening" ? 0.002 : 0;
  const rimScale: number = variant === "changedOpening" ? 1.25 : 1.0;
  const rimY: number = 0.0065 * scale * rimScale;
  const rimZ: number = 0.0095 * scale * rimScale;
  const pocketX: number = 0.003;

  const carrierSketch: IHumanSkinSketch = makeEllipticalLoft(
    [backX, -0.005, 0.004, frontX],
    () => [outerZ, outerY],
    "x",
    [0, 0, 0],
    1.2,
    1000 * outerZ,
    16,
  );
  const cutterSketch: IHumanSkinSketch = makeEllipticalLoft(
    [pocketX, 0.008, frontX + 0.008],
    () => [rimZ, rimY],
    "x",
    [0, rimShiftY, 0],
    0.8,
    1000 * rimZ,
    16,
  );
  const assembly: IHumanSkinNode = {
    type: "difference",
    radius: { share: 0.08, of: ["opening"] },
    children: ["carrier", "opening"],
  };

  const curved: boolean = layoutMode === "multi-ring-curved";
  const cScale: number = curved ? Math.SQRT1_2 : 1.0;
  const box = boxQuads(backX, frontX, -outerY * cScale, outerY * cScale, -outerZ * cScale, outerZ * cScale);
  const vertices: AutoMovieVector3Tuple[] = [...box.vertices];
  const owners: number[] = vertices.map(() => 0);
  const charts: [number, number][] = vertices.map((_, i): [number, number] => [
    i < 4 ? 0 : 0.5,
    (i % 4) / 4,
  ]);
  const rimBase: number = vertices.length;
  const rY: number = rimY * cScale;
  const rZ: number = rimZ * cScale;
  vertices.push(
    [frontX, rimShiftY - rY, -rZ],
    [frontX, rimShiftY + rY, -rZ],
    [frontX, rimShiftY + rY, rZ],
    [frontX, rimShiftY - rY, rZ],
  );
  const floorBase: number = vertices.length;
  vertices.push(
    [pocketX, rimShiftY - rY * 0.85, -rZ * 0.85],
    [pocketX, rimShiftY + rY * 0.85, -rZ * 0.85],
    [pocketX, rimShiftY + rY * 0.85, rZ * 0.85],
    [pocketX, rimShiftY - rY * 0.85, rZ * 0.85],
  );
  for (let k: number = 0; k < 4; ++k) {
    owners.push(1);
    charts.push([0.8, k / 4]);
  }
  for (let k: number = 0; k < 4; ++k) {
    owners.push(1);
    charts.push([1.0, k / 4]);
  }

  const faces: [number, number, number, number][] = [];
  const faceOwners: number[] = [];
  const pushFace = (q: [number, number, number, number], owner: number): void => {
    faces.push(q);
    faceOwners.push(owner);
  };
  for (let f: number = 0; f < box.faces.length; ++f) {
    if (f === 2) continue;
    pushFace(box.faces[f]!, 0);
  }
  const outerRing: readonly number[] = [1, 5, 6, 2];
  for (let k: number = 0; k < 4; ++k) {
    const kn: number = (k + 1) % 4;
    pushFace([outerRing[k]!, outerRing[kn]!, rimBase + kn, rimBase + k], 0);
  }
  for (let k: number = 0; k < 4; ++k) {
    const kn: number = (k + 1) % 4;
    pushFace([rimBase + k, rimBase + kn, floorBase + kn, floorBase + k], 1);
  }
  pushFace([floorBase, floorBase + 1, floorBase + 2, floorBase + 3], 1);

  const rimCreases: [number, number][] = [
    [rimBase, rimBase + 1],
    [rimBase + 1, rimBase + 2],
    [rimBase + 2, rimBase + 3],
    [rimBase + 3, rimBase],
  ];
  const creaseSet: Set<string> = new Set(
    rimCreases.map(([a, b]) => (a < b ? `${a}:${b}` : `${b}:${a}`)),
  );
  const parts: readonly string[] = ["carrier", "lining"];
  const directPatch = buildPatchesFromQuadCage(vertices, faces, faceOwners, parts, 4, {
    creases: creaseSet,
  });

  const exactDistance = (pt: AutoMovieVector3Tuple): number => {
    if (curved) {
      const meanOuter: number = 0.5 * (outerY + outerZ);
      const dOuter: number = Math.max(
        backX - pt[0],
        pt[0] - frontX,
        (AutoMovieGeometryMath.hypot(pt[1] / outerY, pt[2] / outerZ) - 1) * meanOuter,
      );
      const meanRim: number = 0.5 * (rimY + rimZ);
      const dPocket: number = Math.max(
        pocketX - pt[0],
        (AutoMovieGeometryMath.hypot((pt[1] - rimShiftY) / rimY, pt[2] / rimZ) - 1) * meanRim,
      );
      return Math.max(dOuter, -dPocket);
    }
    const dOuter: number = Math.max(
      backX - pt[0],
      pt[0] - frontX,
      Math.abs(pt[1]) - outerY,
      Math.abs(pt[2]) - outerZ,
    );
    const dPocket: number = Math.max(
      pocketX - pt[0],
      Math.abs(pt[1] - rimShiftY) - rimY,
      Math.abs(pt[2]) - rimZ,
    );
    return Math.max(dOuter, -dPocket);
  };

  return {
    kind: "facialAperture",
    variant,
    assembly,
    sketches: { carrier: carrierSketch, opening: cutterSketch },
    directPatch,
    subdivisionCage: {
      vertices,
      faces,
      parts,
      owners,
      faceOwners,
      charts,
      creases: rimCreases,
      pinned: [rimBase, rimBase + 1, rimBase + 2, rimBase + 3],
      targets: vertices,
      levels: 2,
      maxIterations: 35,
      tolerance: 5e-5,
      ...(curved && { projectToLimit: true }),
    },
    stageSpec: {
      expectClosed: true,
      checkSelfIntersections: true,
      expectedEuler: 2,
      openings: [
        {
          feature: "facialAperture",
          side: "midline",
          center: [frontX, rimShiftY, 0],
          axis: [-1, 0, 0],
          radius: Math.max(rimY, rimZ) * 1.25,
          minDepth: 0.005,
          minInteriorSamples: 4,
          orderedRim: [
            [frontX, rimShiftY - rY, -rZ],
            [frontX, rimShiftY + rY, -rZ],
            [frontX, rimShiftY + rY, rZ],
            [frontX, rimShiftY - rY, rZ],
          ],
          rimTolerance: 0.0035,
        },
      ],
    },
    heldOutProbes: [
      { point: [pocketX, rimShiftY, 0], exactSignedDistance: exactDistance },
      { point: [backX, 0, 0], exactSignedDistance: exactDistance },
      { point: [frontX, rimShiftY + rY, rZ], exactSignedDistance: exactDistance },
    ],
    ...(variant === "changedOpening" && {
      unchangedRegionBoxM: [-0.03, -0.04, -0.04, 0.001, 0.04, 0.04],
    }),
  };
}
