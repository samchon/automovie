import {
  AutoMovieGeometryMath,
  AutoMovieGeometryHarmonicFieldOperations,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryModelValidationOperations as Validation,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform as RigidTransform,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstraintError,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionRealization,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FACE_MOTIONS } from "../face-motion/HUMAN_FACE_MOTIONS";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanPlacedRig } from "../skin-rig/IHumanPlacedRig";
import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { placeHumanBones } from "../skin-rig/placeHumanBones";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { stateHumanSkinRig } from "../skin-rig/stateHumanSkinRig";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import { humanGazeJoints } from "./humanGazeJoints";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { deriveHumanLidMargins } from "./deriveHumanLidMargins";
import { deriveHumanLidRig } from "./deriveHumanLidRig";
import { extendHumanLidShares } from "./extendHumanLidShares";
import { measureHumanLidTurn } from "./measureHumanLidTurn";
import { prepareHumanGlobeRadius } from "./prepareHumanGlobeRadius";
import { prepareHumanLidChords } from "./prepareHumanLidChords";
import { prepareHumanLidSurface } from "./prepareHumanLidSurface";
import { prepareHumanLidTargets } from "./prepareHumanLidTargets";
import { selectHumanLidTriangles } from "./selectHumanLidTriangles";
import { weighHumanLids } from "./weighHumanLids";

/** A synthetic globe radius, metres. */
const RADIUS: number = 0.012;

/** The synthetic fissure's margins, degrees above the gaze axis. */
const UPPER: number = 12;
const LOWER: number = -25;

/** A globe's radius in metres, and the margins of its fissure in degrees above the gaze axis. */
interface IEye {
  radius: number;
  upper: number;
  lower: number;
}

/** The eyes on which a law of the lids is tested: the globe of a newborn of 17 mm, and three of adults. */
const EYES: Readonly<Record<"newborn" | "small" | "middle" | "large", IEye>> = {
  newborn: { radius: 0.0085, upper: 11, lower: -24 },
  small: { radius: 0.0115, upper: 10, lower: -24 },
  middle: { radius: RADIUS, upper: UPPER, lower: LOWER },
  large: { radius: 0.0125, upper: 14, lower: -27 },
};

/**
 * Two spherical globes on the tube skeleton's eyes and a lid sheet over each
 * at 0.2 mm, open between the margins, each lid's share falling from 0.9 at
 * its margin to none 45 to 58 degrees away.
 */
function syntheticLids(eye: IEye = EYES.middle): {
  rig: IHumanDerivedSkinRig;
  restBones: readonly IAutoMovieResolvedBone[];
  lids: IHumanLidRig;
  input: Parameters<typeof deriveHumanLidRig>[0];
  positions: number[];
} {
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig();
  const restBones: readonly IAutoMovieResolvedBone[] = placeHumanBones(rig.skeleton.bones);
  const globe: number[] = [];
  for (let i: number = 0; i <= 36; ++i)
    for (let j: number = 0; j < 36; ++j) {
      const a: number = (i * Math.PI) / 36;
      const b: number = (j * 2 * Math.PI) / 36;
      globe.push(
        eye.radius * AutoMovieGeometryMath.cos(a),
        eye.radius * AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.cos(b),
        eye.radius * AutoMovieGeometryMath.sin(a) * AutoMovieGeometryMath.sin(b),
      );
    }
  const positions: number[] = [];
  const upper: number[] = [];
  const lower: number[] = [];
  const eyes = (["leftEye", "rightEye"] as const).map((bone) => {
    const centre = rig.jointPositions.get(bone)!;
    for (let phi: number = -70; phi <= 70; phi += 1)
      for (let theta: number = -30; theta <= 30; theta += 2) {
        if (phi > eye.lower && phi < eye.upper) continue;
        const p: number = (phi * Math.PI) / 180;
        const t: number = (theta * Math.PI) / 180;
        const r: number = eye.radius + 0.0002;
        positions.push(
          centre[0] + r * AutoMovieGeometryMath.cos(p) * AutoMovieGeometryMath.cos(t),
          centre[1] + r * AutoMovieGeometryMath.sin(p),
          centre[2] + r * AutoMovieGeometryMath.cos(p) * AutoMovieGeometryMath.sin(t),
        );
        upper.push(phi >= eye.upper ? 0.9 * Math.max(0, 1 - (phi - eye.upper) / 58) : 0);
        lower.push(phi <= eye.lower ? 0.9 * Math.max(0, 1 - (eye.lower - phi) / 45) : 0);
      }
    return {
      bone,
      rest: rig.skeleton.bones.find((b: IHumanBone): boolean => b.bone === bone)!.rest,
      centre,
      globe,
    };
  });
  const input: Parameters<typeof deriveHumanLidRig>[0] = {
    positions,
    upper: Float64Array.from(upper),
    lower: Float64Array.from(lower),
    eyes,
  };
  const lids: IHumanLidRig | null = deriveHumanLidRig(input);
  assert.ok(lids !== null, "the synthetic lids rest on their globes");
  return { rig, restBones, lids, input, positions };
}

/** The rig of a skin that has these lids, with the channels of its shapes. */
function rigOf(
  { skeleton, jointAxes, restFrames }: IHumanDerivedSkinRig,
  { helpers, expressionJoints }: IHumanLidRig,
  channels: readonly string[] = [],
): IAutoMovieSkinRig {
  return stateHumanSkinRig({
    skeleton: { ...skeleton, helpers, floors: [] },
    jointAxes,
    restFrames,
    expressionJoints: [...expressionJoints, ...humanGazeJoints()],
    channels,
  });
}

function skinOf(...parts: Parameters<typeof rigOf>): IHumanSkinPoser {
  return prepareHumanSkinPoser(rigOf(...parts));
}

/** An eye turned by its clinical angles, degrees. */
function gazeOf(eye: string, flexion: number, twist: number): IAutoMovieRigPose.IValue[] {
  return [
    { coordinate: { of: eye, axis: "flexion" }, value: flexion },
    { coordinate: { of: eye, axis: "twist" }, value: twist },
  ];
}

/** The turn of a lid in a pose, degrees. */
function lidAngle({ poser }: IHumanSkinPoser, { posed }: IHumanPlacedRig, lid: string): number {
  return poser.valueOf({ of: lid, axis: "flexion" })!(posed);
}

describe("deriveHumanLidRig", (): void => {
  test.each(Object.entries(EYES))("a clear lid stays while a piercing chord returns to its clearance, %s eye", (_size, eye): void => {
    // The section x + rho = R has its greatest radius at the pole.
    const radius: IHumanGlobeRadius = prepareHumanGlobeRadius([
      eye.radius, 0, 0, 0, eye.radius, 0, -eye.radius, 0, 0,
    ]);
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    for (let v: number = 0; v < 3; ++v) {
      const rest: AutoMovieVector3Tuple = [1.1 * eye.radius, (v - 1) * 0.001, 0];
      const gap: number = AutoMovieGeometryMath.hypot(...rest) - radius(...rest);
      points.set(v, {
        rest, gap, turn: [0, 0, 0], lift: 0,
      });
      samples.set(v, {
        point: [2 * eye.radius, rest[1], 0], posed: [...rest], gap,
        upper: 0, lower: 0, conform: 1,
      });
    }
    const project: (
      samples: ReadonlyMap<number, IHumanLidSample>,
      surface: IHumanGlobeRadius,
    ) => void = prepareHumanLidChords(points, [0, 1, 2], new Set(), radius);
    project(samples, radius);
    for (const [v, { rest }] of points)
      assert.deepEqual(samples.get(v)!.point, [2 * eye.radius, rest[1], 0]);
    const tip: AutoMovieVector3Tuple = samples.get(1)!.point;
    tip[0] = eye.radius / 2;
    project(samples, radius);
    assert.ok(nclose(tip[0], 1.1 * eye.radius, 1e-12));
  });

  test("a pinned edge inside the globe is named and leaves the lining where the pose puts it", (): void => {
    const radius = (): number => RADIUS;
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    const posed: AutoMovieVector3Tuple[] = [[0.9 * RADIUS, 0, 0], [1.01 * RADIUS, 0.001, 0], [1.1 * RADIUS, 0, 0.001]];
    posed.forEach((point, v) => {
      const rest: AutoMovieVector3Tuple = [1.1 * RADIUS, v * 0.001, 0];
      const gap: number = AutoMovieGeometryMath.hypot(...rest) - RADIUS;
      points.set(v, { rest, gap, turn: [0, 0, 0], lift: 0 });
      samples.set(v, { point: [...point], posed: [...point], gap, upper: 0, lower: 0, conform: 1 });
    });
    const pierced: Set<number> = new Set();
    prepareHumanLidChords(points, [0, 1, 2], new Set([0, 2]), radius, pierced)(samples, radius);
    assert.deepEqual([...pierced], [0]);
    assert.deepEqual(samples.get(0)!.point, posed[0]);
    assert.ok(AutoMovieGeometryMath.hypot(...samples.get(1)!.point) < 1.2 * RADIUS);
  });

  /** Project the free second vertex while the first and third stay pinned. */
  function projectTriangle(
    rest: readonly AutoMovieVector3Tuple[],
    eye: IEye,
    free: AutoMovieVector3Tuple = rest[1]!,
  ): ReadonlyMap<number, IHumanLidSample> {
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    rest.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      const gap: number = AutoMovieGeometryMath.hypot(...p) - eye.radius;
      points.set(v, {
        rest: p, gap, turn: [0, 0, 0], lift: 0,
      });
      const point: AutoMovieVector3Tuple = v === 1 ? [...free] : [...p];
      samples.set(v, {
        point, posed: [...point], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    function radius(): number {
      return eye.radius;
    }
    const project: ReturnType<typeof prepareHumanLidChords> =
      prepareHumanLidChords(points, [0, 1, 2], new Set([0, 2]), radius);
    project(samples, radius);
    return samples;
  }

  /**
   * A stationary chord's nearest point can lie anywhere on the closed interval.
   */
  test.each(Object.values(EYES).flatMap((eye) => [0, 0.18].map((angle) => ({ angle, eye }))))("a clear resting lining stays fixed at angle $angle, globe of $eye.radius m", ({ angle, eye }): void => {
    const r: number = 1.01 * eye.radius;
    const length: number = 1.02 * eye.radius;
    const rest: AutoMovieVector3Tuple[] = [
      [r, 0, 0], [length * AutoMovieGeometryMath.cos(angle), length * AutoMovieGeometryMath.sin(angle), 0], [r, 0, r],
    ];
    const samples: ReadonlyMap<number, IHumanLidSample> = projectTriangle(rest, eye);
    for (const [v, sample] of samples)
      for (const k of [0, 1, 2])
        assert.ok(nclose(sample.point[k]!, rest[v]![k]!, Number.EPSILON * r));
  });

  /**
   * A lining triangle has one movable corner and a fixed posterior edge.
   */
  test.each(Object.values(EYES).flatMap((eye) => [false, true].map((unequal) => ({ unequal, eye }))))("the lining clears the sphere with one free endpoint, unequal radii $unequal, globe of $eye.radius m", ({ unequal, eye }): void => {
    const r: number = unequal ? eye.radius * 1.002 : eye.radius + 0.00003;
    // The second chord clears the sphere at rest by 0.02% of the radius.
    const angle: number = unequal ? 2 * AutoMovieGeometryMath.acos(1.0002 / 1.002) : 0.04;
    const turn: number = unequal ? Math.PI / 10 : Math.PI / 2;
    const length: number = unequal ? eye.radius * 1.02 : r;
    const rest: AutoMovieVector3Tuple[] = [
      [r, 0, 0], [r * AutoMovieGeometryMath.cos(angle), r * AutoMovieGeometryMath.sin(angle), 0], [r, 0, 3 * r],
    ];
    const samples: ReadonlyMap<number, IHumanLidSample> = projectTriangle(rest, eye, [
      length * AutoMovieGeometryMath.cos(turn), length * AutoMovieGeometryMath.sin(turn), 0,
    ]);
    // The bound is the same picometre resolution as the depth projection.
    for (const v of [0, 2])
      for (let axis: number = 0; axis < 3; ++axis)
        assert.ok(nclose(samples.get(v)!.point[axis]!, rest[v]![axis]!, 1e-12));
    const [x, y, z]: AutoMovieVector3Tuple = samples.get(1)!.point;
    const midpoint: number = AutoMovieGeometryMath.hypot(r + x, y, z) / 2;
    assert.ok(midpoint >= eye.radius, `the midpoint entered the sphere by ${eye.radius - midpoint} m`);
    // The perpendicular from the origin lands on the segment or its nearest endpoint.
    const area: number = r * AutoMovieGeometryMath.hypot(y, z);
    const distance: number = x >= r ? r : area / AutoMovieGeometryMath.hypot(x - r, y, z);
    assert.ok(distance >= eye.radius, `the chord entered the sphere by ${eye.radius - distance} m`);
  });

  test("an eye keeps every triangle at its vertices and no other", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!, vertices: [0], margins: [[0], [0]],
    };
    const positions: number[] = [
      0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0,
      2, 0, 0, 3, 0, 0, 2, 1, 0,
    ];
    const indices: number[] = [0, 1, 2, 5, 6, 7, 0, 2, 3, 0, 3, 4, 0, 4, 1];
    const selected: readonly number[] = selectHumanLidTriangles([side], indices);
    assert.deepEqual(selected, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
    for (const patch of [selected, indices]) {
      const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
        AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
          positions, indices: patch,
          free: Uint8Array.of(1, 0, 0, 0, 0, 0, 0, 0),
        });
      const rhs: Float64Array = new Float64Array(1);
      field.boundary.row.forEach((row: number, e: number): void => {
        if (field.boundary.vertex[e] === 4) rhs[row]! += field.boundary.weight[e]!;
      });
      // A quarter turn permutes four equal spokes. The centre gets one
      // quarter of the unit boundary load with only scalar solve roundoff.
      assert.ok(nclose(field.solve(rhs, 1)[0]!, 0.25, 8 * Number.EPSILON));
    }
  });

  test.each([false, true])("both apertures find their surface in either order of the triangles (reversed %s)", (reverse: boolean): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const positions: number[] = [];
    const indices: number[] = [];
    const gap: number = 0.0002;
    for (const [eye, side] of lids.sides.entries()) {
      const base: number = 5 * eye;
      side.vertices = [base, base + 1, base + 2, base + 3, base + 4];
      side.margins = [[base, base + 1, base + 2], [base, base + 3, base + 2]];
      side.gaps = new Float64Array(5).fill(gap);
      for (const [angle, lateral] of [[0, -0.5], [0.3, 0], [0, 0.5], [-0.3, 0], [0.4, 0]] as const) {
        const z: number = lateral * RADIUS;
        const radial: number = Math.sqrt((RADIUS + gap) * (RADIUS + gap) - z * z);
        positions.push(side.centre[0] + radial * AutoMovieGeometryMath.cos(angle),
          side.centre[1] + radial * AutoMovieGeometryMath.sin(angle), side.centre[2] + z);
      }
      indices.push(base, base + 1, base + 4, base + 1, base + 2, base + 4);
    }
    positions.push(0, 0, 0, 1, 0, 0, 0, 1, 0);
    indices.push(10, 11, 12);
    const ordered: number[] = reverse
      ? indices.flatMap((_, i) => i % 3 === 0 ? [indices.slice(i, i + 3)] : []).reverse().flat()
      : indices;
    const count: number = positions.length / 3;
    lids.upper = new Float64Array(count);
    lids.lower = new Float64Array(count);
    lids.influence.clear();
    weighHumanLids(lids, ["head"], new Array<number>(4 * count).fill(0),
      Array.from({ length: 4 * count }, (_: unknown, i: number): number => Number(i % 4 === 0)),
      { positions, indices: ordered, coordinates: new Array<number>(3 * count).fill(0), owners: ["eye.pocket"] });
    for (const side of lids.sides) assert.ok(side.surface);
  });

  /**
   * Check the first lining edge behind a closing margin on a spherical eye.
   */
  test("closing the aperture carries the orbital lining without driving an edge through the globe", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const gap: number = 0.00003;
    const a: number = 0.3;
    const end: number = 0.8;
    const points: AutoMovieVector3Tuple[] = [];
    function add(angle: number, lateral: number = 0): void {
      const x: number = Math.sqrt((RADIUS + gap) * (RADIUS + gap) - lateral * lateral);
      points.push([x * AutoMovieGeometryMath.cos(angle), x * AutoMovieGeometryMath.sin(angle), lateral]);
    }
    add(0, -end * RADIUS);
    add(a);
    add(0, end * RADIUS);
    add(-a);
    add(a + 0.04);
    add(a + 0.08);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: points.map((_: AutoMovieVector3Tuple, i: number): number => i),
      gaps: new Float64Array(points.length).fill(gap),
    };
    const rig: IHumanLidRig = {
      ...lids,
      sides: [side],
      upper: new Float64Array([0, 1, 0, 0, 0, 0]),
      lower: new Float64Array([0, 0, 0, 1, 0, 0]),
      influence: new Map(),
    };
    const weights: number[] = points.flatMap((): number[] => [1, 0, 0, 0]);
    weighHumanLids(
      rig, ["head", side.upper, side.lower],
      new Array<number>(weights.length).fill(0), weights,
      {
        positions: points.flat(),
        indices: [0, 1, 4, 1, 2, 4, 0, 4, 5, 2, 5, 4],
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
    );
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      const point: AutoMovieVector3Tuple = i === 1 || i === 3 ? [RADIUS + gap, 0, 0] : [...p];
      samples.set(i, {
        point, posed: [...point], gap, upper: rig.upper[i]!, lower: rig.lower[i]!, conform: 1,
      });
    });
    assert.ok(side.surface, "the pocket binds no lid surface");
    side.surface.project(samples, (): number => RADIUS, 1, 0, new Map());
    const edge: AutoMovieVector3Tuple = samples.get(1)!.point;
    const next: AutoMovieVector3Tuple = samples.get(4)!.point;
    assert.ok(next[1] > edge[1], "the lining folded over the closed upper edge");
    for (const point of [edge, next]) {
      const clearance: number = AutoMovieGeometryMath.hypot(...point) - RADIUS;
      assert.ok(clearance >= 0, "the vertex entered the globe");
      // Only roundoff and the picometre depth solve affect this synthetic sphere.
      assert.ok(nclose(clearance, gap, 1e-11));
    }
    const distance: number = AutoMovieGeometryMath.hypot(...edge.map(
      (x: number, i: number): number => (x + next[i]!) / 2,
    ) as AutoMovieVector3Tuple);
    assert.ok(distance >= RADIUS, `the chord entered the globe by ${RADIUS - distance} m`);
  });

  /**
   * An eye whose margins open by `half` radians to either side over the pupil and by a share of it at
   * each sine of a lateral angle, turned by `slant` radians about the gaze. The upper margin has the
   * first samples and the lower one the rest, without the corners that both share.
   */
  function blinkSurface(fraction: number, eye: IEye, { margin = [[-0.6, 0], [-0.3, 1 / 3], [0, 1], [0.3, 1 / 3], [0.6, 0]], half = 0.3, slant = 0 }: {
    readonly margin?: readonly (readonly [lateral: number, share: number])[];
    readonly half?: number;
    readonly slant?: number;
  } = {}): ReadonlyMap<number, IHumanLidSample> {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    const gap: number = 0.0002;
    const r: number = eye.radius + gap;
    const points: AutoMovieVector3Tuple[] = [];
    for (const [lateral, share] of [
      ...margin,
      ...margin.slice(1, -1).map(([at, open]) => [at, -open] as const),
    ]) {
      const radius: number = r * Math.sqrt(1 - lateral * lateral);
      const [up, aside]: [number, number] = [radius * AutoMovieGeometryMath.sin(share * half), r * lateral];
      points.push([
        radius * AutoMovieGeometryMath.cos(share * half),
        up * AutoMovieGeometryMath.cos(slant) - aside * AutoMovieGeometryMath.sin(slant),
        up * AutoMovieGeometryMath.sin(slant) + aside * AutoMovieGeometryMath.cos(slant),
      ]);
    }
    const end: number = margin.length - 1;
    const upperPath: number[] = margin.map((_, k: number): number => k);
    const lowerPath: number[] = upperPath.map((k: number): number => k === 0 || k === end ? k : end + k);
    const vertices: number[] = points.map((_: AutoMovieVector3Tuple, v: number): number => v);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 1.5, 0],
      radius: (): number => eye.radius,
      equator: eye.radius,
      contact: 2 * half * 180 / Math.PI,
      margins: [upperPath, lowerPath],
      vertices,
      gaps: new Float64Array(points.length).fill(gap),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flatMap(([x, y, z]: AutoMovieVector3Tuple): number[] => [x, y + side.centre[1], z]),
        indices: upperPath.slice(1).flatMap((next: number, k: number): number[] => [
          ...(k === 0 ? [] : [k, next, lowerPath[k]!]),
          ...(next === end ? [] : [lowerPath[k]!, next, lowerPath[next]!]),
        ]),
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
    );
    assert.ok(surface);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      samples.set(v, {
        point: [...p], posed: [...p], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    const { upper, lower } = HUMAN_FACE_MOTIONS.eyeBlink!.lids!;
    const pitch: number = fraction * half * (upper - lower) / (upper + lower);
    surface.project(samples, side.radius, fraction, pitch, new Map());
    return samples;
  }

  // Each pair meets where the blink's share of the straight line between its
  // two points points to. The lids turn there the shortest way, in proportion to the blink.
  test.each(Object.values(EYES).flatMap((eye) => [0.5, 1].map((weight) => ({ weight, eye }))))("a blink at $weight carries each pair its share of the way to its meeting, globe of $eye.radius m", ({ weight, eye }): void => {
    const samples: ReadonlyMap<number, IHumanLidSample> = blinkSurface(weight, eye);
    const { upper, lower } = HUMAN_FACE_MOTIONS.eyeBlink!.lids!;
    const share: number = upper / (upper + lower);
    const angle = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...measureHumanLidTurn(a, b));
    for (const upperOne of [1, 2, 3]) {
      const [p, q]: AutoMovieVector3Tuple[] = [upperOne, upperOne + 4].map((v: number): AutoMovieVector3Tuple => samples.get(v)!.posed);
      const meeting: AutoMovieVector3Tuple = p!.map((value: number, k: number): number => value + share * (q![k]! - value)) as AutoMovieVector3Tuple;
      for (const v of [upperOne, upperOne + 4]) {
        const { posed, point }: IHumanLidSample = samples.get(v)!;
        const whole: number = angle(posed, meeting);
        assert.ok(nclose(angle(posed, point), weight * whole, 1e-12), `vertex ${v} went ${angle(posed, point)} rad`);
        assert.ok(nclose(angle(point, meeting), (1 - weight) * whole, 1e-12), `vertex ${v} left its way`);
      }
    }
  });

  // The height is the chord between the margins over the pupil. Each globe comes once more 10 % larger
  // under the same height, and the lids keep the same millimetres off it.
  test.each([7, 10, 14].flatMap((height) => [11, 12, 13].flatMap((size) => [0, 10].map((slant) => ({ height, size, slant })))))("a blink shuts an opening of $height mm, slanted by $slant degrees, all along a globe of $size mm", ({ height, size, slant }): void => {
    const margin = Array.from({ length: 13 }, (_: unknown, k: number): [number, number] =>
      [(k - 6) / 10, 1 - ((k - 6) / 6) * ((k - 6) / 6)]);
    for (const radius of [size / 1000, 1.1 * size / 1000]) {
      const samples: ReadonlyMap<number, IHumanLidSample> = blinkSurface(1, { ...EYES.middle, radius }, {
        margin, half: AutoMovieGeometryMath.asin(height / 2000 / radius), slant: slant * Math.PI / 180,
      });
      for (let upperOne: number = 1; upperOne < 12; ++upperOne) {
        const [p, q]: AutoMovieVector3Tuple[] = [upperOne, upperOne + 12].map((v: number): AutoMovieVector3Tuple => samples.get(v)!.point);
        const open: number = 1000 * AutoMovieGeometryMath.hypot(p![0] - q![0], p![1] - q![1], p![2] - q![2]);
        assert.ok(open < 0.1, `sample ${upperOne} leaves ${open} mm open`);
      }
      for (const [v, { point, gap }] of samples)
        assert.ok(AutoMovieGeometryMath.hypot(...point) >= radius + gap - 1e-12, `vertex ${v} lies ${AutoMovieGeometryMath.hypot(...point) - radius} m off the globe`);
    }
  });

  test.each(Object.entries(EYES))("the closed margins keep their order under independent rounding, %s eye", (_size, eye): void => {
    const samples: ReadonlyMap<number, IHumanLidSample> = blinkSurface(1, eye);
    for (const v of [1, 2, 3]) {
      const upper: number = 1.5 + samples.get(v)!.point[1];
      const lower: number = 1.5 + samples.get(v + 4)!.point[1];
      assert.ok(upper - Number.EPSILON >= lower + Number.EPSILON,
        `vertex ${v} has only ${upper - lower} m between margins`);
      assert.ok(upper - lower <= 1e-9, `vertex ${v} left an open seam`);
    }
  });

  /**
   * Common pitch must preserve the lateral order of a spherical aperture.
   */
  test.each(Object.entries(EYES))("common pitch preserves lateral coordinates up to both canthi, %s eye", (_size, eye): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    const gap: number = 0.0002;
    const r: number = eye.radius + gap;
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.6 * r, 0, 0.8 * r],
      [0.8 * r, -0.6 * r, 0],
      [Math.sqrt(0.91) * r, 0, -0.3 * r],
      [Math.sqrt(0.84) * r, 0, 0.4 * r],
    ];
    const vertices: number[] = points.map((_: AutoMovieVector3Tuple, v: number): number => v);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => eye.radius,
      equator: eye.radius,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices,
      gaps: new Float64Array(points.length).fill(gap),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(), indices: [0, 1, 2, 0, 2, 3],
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
    );
    assert.ok(surface);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      samples.set(v, {
        point: [...p], posed: [...p], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    const pitch: number = Math.PI / 6;
    surface.project(samples, side.radius, 0, pitch, new Map());
    const fractions: number[] = [0, 1, 0, 1, 0.75, 0.75];
    for (const v of vertices) {
      const [x, y, z]: AutoMovieVector3Tuple = points[v]!;
      const [px, py, pz]: AutoMovieVector3Tuple = samples.get(v)!.point;
      // Closed-form rotations on a sphere incur only rounding error.
      assert.ok(nclose(pz, z, 1e-12), `lateral drift at ${v} by ${pz - z} m`);
      assert.ok(nclose(AutoMovieGeometryMath.atan2(py, px), AutoMovieGeometryMath.atan2(y, x) - pitch * fractions[v]!, 1e-12));
    }
  });

  /**
   * Continue the anterior motion over the entire orbital support.
   */
  test.each(Object.values(EYES).flatMap((eye) => [false, true].map((rear) => ({ rear, eye }))))("the outer orbital skin takes the angular mean, rear chart $rear, globe of $eye.radius m", ({ rear, eye }): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    const r: number = eye.radius + 0.0002;
    const x: number = eye.radius + 0.006;
    const offset: number = 0.004;
    const angle: number = rear ? 179 * Math.PI / 180 : 0;
    const cosine: number = AutoMovieGeometryMath.cos(angle);
    const sine: number = AutoMovieGeometryMath.sin(angle);
    function place(distance: number, lateral: number): AutoMovieVector3Tuple {
      return [distance * cosine, distance * sine, lateral];
    }
    const vertices: number[] = rear ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r], [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r], [0.8 * r, -0.6 * r, 0],
      place(x - offset, 0), place(x, offset), place(x + offset, 0),
    ];
    const gaps: Float64Array = Float64Array.from(
      points, (p: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...p) - eye.radius,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => eye.radius,
      equator: eye.radius,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices,
      gaps: Float64Array.from(vertices, (v: number): number => gaps[v]!),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(), indices: [4, 5, 6],
        coordinates: points.flatMap((_: AutoMovieVector3Tuple, i: number): number[] =>
          [i < (rear ? 4 : 5) ? 0 : 1, 0, 0],
        ),
        owners: ["eye.pocket", "trunk"],
      },
    );
    assert.ok(binding);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      samples.set(i, {
        point: [...p], posed: [...p], gap: gaps[i]!,
        upper: 0, lower: 0, conform: 0,
      });
    });
    const pitch: number = rear ? 0 : Math.PI / 6;
    binding.project(samples, side.radius, 0, pitch, new Map<number, IHumanLidShift>([
      [6, { position: [0, -2 * points[6]![1], 0], normal: [0, 0, 0] }],
    ]));
    const [px, py, pz]: AutoMovieVector3Tuple = samples.get(5)!.point;
    // One unknown makes the harmonic solve exact up to floating-point rounding.
    assert.ok(nclose(px, rear ? -x : x * AutoMovieGeometryMath.cos(pitch / 2), 1e-12));
    assert.ok(nclose(py, -x * AutoMovieGeometryMath.sin(pitch / 2), 1e-12));
    assert.ok(nclose(pz, offset, 1e-12));
  });

  test("a lid that has left the cornea keeps no step of it", (): void => {
    const eye: IEye = EYES.middle;
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    /** A cornea one millimetre proud, which ends in a step 0.5 rad off the gaze. */
    const radius = (x: number, y: number, z: number): number =>
      eye.radius + (AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(y, z), x) < 0.5 ? 0.001 : 0);
    const r: number = eye.radius + 0.0002;
    const x: number = eye.radius + 0.004;
    // Two points of the skin on either side of the step, as far from the middle of the eye.
    const place = (angle: number, lateral: number): AutoMovieVector3Tuple =>
      [x * AutoMovieGeometryMath.cos(angle), x * AutoMovieGeometryMath.sin(angle) * AutoMovieGeometryMath.cos(lateral), x * AutoMovieGeometryMath.sin(angle) * AutoMovieGeometryMath.sin(lateral)];
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r], [0.8 * r, 0.6 * r, 0], [0.8 * r, 0, 0.6 * r], [0.8 * r, -0.6 * r, 0],
      place(0.48, 0), place(0.52, 0), place(0.5, 0.2), place(0.5, -0.2),
    ];
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!, centre: [0, 0, 0], radius: (): number => eye.radius, equator: eye.radius,
      margins: [[0, 1, 2], [0, 3, 2]], vertices: [0, 1, 2, 3, 4, 5],
      gaps: Float64Array.from(points.slice(0, 6), (p: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...p) - eye.radius),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(side, {
      positions: points.flat(), indices: [4, 6, 5, 4, 5, 7],
      coordinates: points.flatMap((_: AutoMovieVector3Tuple, i: number): number[] => [i < 4 ? 0 : 1, 0, 0]),
      owners: ["eye.pocket", "trunk"],
    });
    assert.ok(binding);
    const samples: Map<number, IHumanLidSample> = new Map(points.map((p, i): [number, IHumanLidSample] =>
      [i, { point: [...p], posed: [...p], gap: 0, upper: 0, lower: 0, conform: 0 }]));
    binding.project(samples, radius, 0, 0, new Map());
    for (const v of [4, 5]) assert.ok(nclose(AutoMovieGeometryMath.hypot(...samples.get(v)!.point), x, 1e-12), `vertex ${v} took the step`);
  });

  test("extends direct cheekSquint displacements smoothly across the orbital patch with C1 Hermite harmonic weights", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    // Same isosceles orbital patch as above: vertex 5 sits at harmonic s = 0.5
    // between the lid's edge (vertex 4, s = 1) and outer orbital rim (vertex 6, s = 0).
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
    ];
    const gaps: Float64Array = Float64Array.from(
      points,
      (p: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...p) - RADIUS,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(),
        indices: [4, 5, 6],
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
    );
    assert.ok(binding);
    // Raise outer orbital rim vertex 6 vertically by 4 mm (modeling cheekSquint).
    const dy: number = 0.004;
    const extended: Map<number, AutoMovieVector3Tuple> = binding.extend(
      new Map([[6, [0, dy, 0]]]),
    );
    const d5: AutoMovieVector3Tuple | undefined = extended.get(5);
    assert.ok(d5 !== undefined, "expected free orbital vertex 5 to receive harmonic cheekSquint extension");
    const thetaOuter: number = AutoMovieGeometryMath.atan2(dy, points[6]![0]);
    const theta5: number = AutoMovieGeometryMath.atan2(points[5]![1] + d5[1], points[5]![0] + d5[0]);
    // At s = 0.5, Hermite outer weight (1 - s)^2 (1 + 2s) = 0.5 -> exact half angular elevation.
    assert.ok(
      nclose(theta5, thetaOuter / 2, 1e-12),
      `orbital vertex elevation ${theta5} differed from half outer elevation ${thetaOuter / 2}`,
    );
    // The lid's edge (vertex 4) receives zero direct outer-channel shift.
    assert.equal(extended.get(4), undefined);
  });

  test("extends combined gaze faceShift and direct blink outer boundary motions across the orbital patch", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
    ];
    const gaps: Float64Array = Float64Array.from(
      points,
      (p: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...p) - RADIUS,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(),
        indices: [4, 5, 6],
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
    );
    assert.ok(binding);
    const dyGaze: number = -0.003;
    const dyBlink: number = 0.001;
    const samples: Map<number, IHumanLidSample> = new Map(
      points.map((p: AutoMovieVector3Tuple, v: number): [number, IHumanLidSample] => [
        v,
        {
          point: v === 6 ? [p[0], p[1] + dyGaze, p[2]] : [...p],
          upper: 0,
          lower: 0,
          gap: gaps[v]!,
          conform: 0,
          posed: [...p],
        },
      ]),
    );
    const carried: Map<number, { position: AutoMovieVector3Tuple; normal: AutoMovieVector3Tuple }> =
      new Map([[6, { position: [0, dyBlink, 0], normal: [0, 0, 0] }]]);
    // With closure = 0 and pitch = 0, vertex 4 on the lid's edge stays still while
    // outer rim vertex 6 combines gaze faceShift (`samples`) and direct blink (`carried`).
    binding.project(samples, side.radius, 0, 0, carried);
    const p5: AutoMovieVector3Tuple = samples.get(5)!.point;
    const thetaOuter: number = AutoMovieGeometryMath.atan2(dyGaze + dyBlink, points[6]![0]);
    const theta5: number = AutoMovieGeometryMath.atan2(p5[1], p5[0]);
    assert.ok(
      nclose(theta5, thetaOuter / 2, 1e-12),
      `orbital vertex elevation ${theta5} differed from half combined gaze+blink outer elevation ${thetaOuter / 2}`,
    );
  });

  test("downBlink preserves direct blink shift outside the lid surface and keeps the orbital rim continuous", (): void => {
    const { rig, lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const baseSide: IHumanLidRig.ISide = lids.sides[0]!;
    const [cx, cy, cz]: typeof baseSide.centre = baseSide.centre;
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    const localPoints: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
      [x + 2 * offset, 0, 0],
    ];
    const points: AutoMovieVector3Tuple[] = localPoints.map(
      ([lx, ly, lz]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [cx + lx, cy + ly, cz + lz],
    );
    const gaps: Float64Array = Float64Array.from(
      localPoints,
      (p: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(...p) - RADIUS,
    );
    const positions: number[] = points.flat();
    const indices: number[] = [4, 5, 6, 5, 7, 6];
    const normals: number[] = new Array<number>(positions.length).fill(0);
    for (let v: number = 0; v < points.length; ++v) normals[3 * v + 1] = 1;
    const side: IHumanLidRig.ISide = {
      ...baseSide,
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions,
        indices,
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
    );
    assert.ok(surface);
    side.surface = surface;
    const palette: string[] = ["head", side.upper, side.lower];
    const boneIndices: number[] = new Array<number>(4 * points.length).fill(0);
    const weights: number[] = new Array<number>(4 * points.length).fill(0);
    for (let v: number = 0; v < points.length; ++v) weights[4 * v] = 1;
    const suffix: string = side.eye === "leftEye" ? "Left" : "Right";
    const blinkName: string = `eyeBlink${suffix}`;
    const blinkShift: AutoMovieVector3Tuple = [-0.0011, 0.0007, 0.0009];
    const skin: IHumanSkinPoser = skinOf(rig, lids, [blinkName]);
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      rig: { ...lids, sides: [side] },
      skin,
      positions,
      palette,
      boneIndices,
      weights,
      carried: [
        { name: blinkName, indices: [6, 7], positions: [...blinkShift, ...blinkShift], normals: null },
      ],
      gaze: humanGazeJoints(),
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices }),
    });
    const downBlinkTarget: IAutoMovieMeshMorphTarget | undefined = targets.find(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === `${blinkName}_eyeLookDown${suffix}`,
    );
    assert.ok(downBlinkTarget !== undefined, "expected downBlink product corrective");
    // Exterior vertices 6 and 7 (outside `surface.vertices`) must never receive
    // a cancelling `-eyeBlink` shift from `downBlink`.
    for (const v of [6, 7]) {
      const row: number = downBlinkTarget.indices!.indexOf(v);
      if (row >= 0) {
        const mag: number = AutoMovieGeometryMath.hypot(
          downBlinkTarget.positions[3 * row]!,
          downBlinkTarget.positions[3 * row + 1]!,
          downBlinkTarget.positions[3 * row + 2]!,
        );
        assert.ok(
          mag < 1e-12,
          `exterior vertex ${v} received spurious downBlink displacement ${mag * 1000} mm`,
        );
      }
    }
    // Evaluate full downward blink (eye flexed down + eyeBlink=1) and confirm
    // exterior vertices 6 and 7 keep the exact sum `blinkShift`.
    const placed: IHumanPlacedRig = skin.place([
      ...gazeOf(side.eye, HUMAN_EYE_TURN.down, 0),
      { coordinate: { of: blinkName }, value: 1 },
    ]);
    const active: number[] = RigPose.prepareShapeWeights(targets, skin.poser)(placed.posed);
    const blinkIdx: number = targets.findIndex(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === blinkName,
    );
    assert.equal(active[blinkIdx], 1);
    const posed: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      {
        positions,
        indices,
        normals,
        targets,
        uvs: null,
        skin: { joints: palette, boneIndices, weights, method: "linear" },
      },
      skin.rest,
    )(placed.bones, new Float64Array(positions.length), active);
    for (const v of [6, 7]) {
      for (let a: number = 0; a < 3; ++a) {
        const expected: number = positions[3 * v + a]! + blinkShift[a]!;
        assert.ok(
          nclose(posed[3 * v + a]!, expected, 1e-12),
          `exterior vertex ${v} axis ${a}: got ${posed[3 * v + a]}, expected ${expected}`,
        );
      }
    }
  });

  /**
   * A triangle across the driven rim has one directly displaced corner.
   */
  test("the eyelid corrective shades the combined face and helper motion", (): void => {
    const { rig, lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    const [cx, cy, cz]: typeof side.centre = side.centre;
    const x: number = cx + RADIUS + 0.0002;
    const positions: number[] = [x, cy, cz, x, cy, cz + 0.003, x, cy + 0.003, cz];
    const normals: number[] = [-1, 0, 0, -1, 0, 0, -1, 0, 0];
    const indices: number[] = [0, 1, 2];
    const palette: string[] = ["head", side.upper, side.lower];
    const boneIndices: number[] = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const name: string = side.eye === "leftEye" ? "eyeBlinkLeft" : "eyeBlinkRight";
    const skin: IHumanSkinPoser = skinOf(rig, lids, [name]);
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      rig: {
        ...lids,
        sides: [{ ...side, vertices: [0], gaps: new Float64Array([0.0002]) }],
      },
      skin, positions, palette, boneIndices, weights,
      carried: [{ name, indices: [1], positions: [0.002, 0, 0], normals: null }],
      gaze: humanGazeJoints(),
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices }),
    });
    const placed: IHumanPlacedRig = skin.place([{ coordinate: { of: name }, value: 1 }]);
    const active: number[] = RigPose.prepareShapeWeights(targets, skin.poser)(placed.posed);
    const channel: number = targets.findIndex((t: IAutoMovieMeshMorphTarget): boolean => t.name === name);
    assert.equal(active[channel], 1);
    const p: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      {
        positions, indices, normals, targets, uvs: null,
        skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
      },
      skin.rest,
    )(placed.bones, new Float64Array(9), active);
    const a: number = p[3]! - p[0]!;
    const b: number = p[4]! - p[1]!;
    const c: number = p[5]! - p[2]!;
    const d: number = p[6]! - p[0]!;
    const e: number = p[7]! - p[1]!;
    const f: number = p[8]! - p[2]!;
    const cross: AutoMovieVector3Tuple = [b * f - c * e, c * d - a * f, a * e - b * d];
    const length: number = AutoMovieGeometryMath.hypot(...cross);
    const normal: number[] = normals.slice(6);
    targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
      const row: number = target.indices!.indexOf(2);
      if (row < 0) return;
      for (let axis: number = 0; axis < 3; ++axis)
        normal[axis]! += active[i]! * target.normals![3 * row + axis]!;
    });
    // A single incident face leaves only floating-point accumulation error.
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(nclose(normal[axis]!, cross[axis]! / length, 1e-10));
  });

  test.each([0, 1])("the pocket's rim owns its seam with helper share %s", (share: number): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    // The pocket ends at the row at zero.
    // The last row lies outside the lid binding. The uneven inner rows
    // at one and three mm must retain a linear field over four mm.
    const positions: number[] = [];
    const coordinates: number[] = [];
    const indices: number[] = [];
    const heights: number[] = [-1, 0, 1, 3, 4];
    for (const [row, y] of heights.entries())
      for (let col: number = 0; col < 3; ++col) {
        positions.push(RADIUS, y / 1000, col / 1000);
        coordinates.push(row < 2 ? 1 : 0, y, col);
        if (row === heights.length - 1 || col === 2) continue;
        const v: number = row * 3 + col;
        indices.push(v, v + 1, v + 4, v, v + 4, v + 3);
      }
    const mesh: IAutoMovieConstructionRealization.IMesh = {
      positions, indices, coordinates, owners: ["trunk", "eye.pocket"],
    };
    const count: number = positions.length / 3;
    const upper: Float64Array = new Float64Array(count);
    upper.fill(share, 0, 6);
    upper.set([0.84, 0.27, 0], 6);
    const rig: IHumanLidRig = {
      ...lids,
      ...deriveHumanLidMargins(mesh),
      sides: [{ ...side, gaps: new Float64Array(count - 3).fill(RADIUS), vertices: Array.from({ length: count - 3 }, (_: unknown, i: number): number => i) }],
      upper,
      lower: new Float64Array(count),
    };
    const weights: number[] = new Array<number>(4 * count).fill(0);
    const bones: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      rig, ["head", side.upper, side.lower], bones, weights,
      mesh,
    );
    for (let v: number = 0; v < count; ++v) {
      const expected: number = Math.min(1, 1 - heights[Math.floor(v / 3)]! / 4);
      const joint: number = share * expected;
      assert.ok(nclose(upper[v]!, joint, 1e-9), `v${v} takes ${upper[v]} instead of ${joint}`);
      assert.ok(nclose(rig.influence.get(v) ?? 0, expected, 1e-9),
        `v${v} has cover ${rig.influence.get(v) ?? 0} instead of ${expected}`);
      const offset: number = 4 * v;
      let actual: number = 0;
      for (let i: number = offset; i < offset + 4; ++i)
        if (bones[i] === 1) actual += weights[i]!;
      assert.ok(nclose(actual, joint, 1e-9));
    }
  });

  test.each(Object.entries(EYES))("the skin over the globe stays outside it as the head turns on the trunk, %s eye", (_size, eye): void => {
    const { lids, positions }: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    const palette: readonly string[] = ["head", "chest", ...lids.helpers.map(({ bone }): string => bone)];
    const count: number = positions.length / 3;
    // The mean share of the bones below the head that the heat of the skin leaves there.
    const bones: number[] = Array.from({ length: count }, (): number[] => [0, 1, 0, 0]).flat();
    const weights: number[] = Array.from({ length: count }, (): number[] => [0.98, 0.02, 0, 0]).flat();
    weighHumanLids(lids, palette, bones, weights, {
      positions, indices: [], coordinates: new Array<number>(3 * count).fill(0), owners: ["trunk"],
    });
    const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    // A sixth of a revolution about the vertical.
    const turned: IAutoMovieRigidTransform = { ...still, rotation: { x: 0, y: 0.5, z: 0, w: Math.sqrt(0.75) } };
    let nearest: number = Infinity;
    for (const { centre, vertices } of lids.sides) {
      const globe: IAutoMovieVector3 = RigidTransform.preparePoint(turned)({ x: centre[0], y: centre[1], z: centre[2] });
      for (const v of vertices) {
        let trunk: number = 0;
        for (let k: number = 4 * v; k < 4 * v + 4; ++k) if (bones[k] === 1) trunk += weights[k]!;
        const place: IAutoMovieVector3 = RigidTransform.preparePoint(RigidTransform.blend([turned, still], [1 - trunk, trunk]))(
          { x: positions[3 * v]!, y: positions[3 * v + 1]!, z: positions[3 * v + 2]! });
        nearest = Math.min(nearest, AutoMovieGeometryMath.hypot(place.x - globe.x, place.y - globe.y, place.z - globe.z));
      }
    }
    assert.ok(nearest >= eye.radius, `the skin entered the globe by ${eye.radius - nearest} m`);
  });

  test("the smoothing boundary preserves contact samples and the pocket's rim", (): void => {
    const { lids } = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    // The second point belongs to the globe-side margin despite being
    // stored on the outer skin chart. The first one is fixed by the rim.
    const upper: Float64Array = new Float64Array([1, 0.2, 0, 0]);
    const rig: IHumanLidRig = {
      ...lids,
      sides: [{
        ...side, vertices: [0, 1, 2],
        gaps: new Float64Array([RADIUS, side.marginGap, RADIUS]),
      }],
      upper, lower: new Float64Array(4), influence: new Map([[0, 1]]),
    };
    extendHumanLidShares(rig, {
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      indices: [0, 1, 2, 0, 2, 3],
      coordinates: [0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0],
      owners: ["trunk", "eye.pocket"],
    });
    assert.equal(upper[0], 1);
    assert.equal(upper[1], 0.2);
    assert.ok(nclose(upper[2]!, 0.1, 1e-9));
  });

  test("the posterior boundary follows both arches of the pocket", (): void => {
    const { margins } = deriveHumanLidMargins({
      owners: ["eye.pocket", "eyelid.right"],
      positions: [
        0, 0, 0.01, 0, 0.003, 0.02, 0, 0.003, 0.03, 0, 0, 0.04,
        0, -0.005, 0.025, 0.001, 0, 0.025,
      ],
      coordinates: [0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4, 1, 0, 0],
      indices: [0, 1, 5, 5, 1, 2, 2, 5, 3, 3, 4, 5, 4, 0, 5],
    });
    assert.deepEqual(margins.get(1), [[0, 1, 2, 3], [0, 4, 3]]);
    assert.equal(margins.has(-1), false);
  });

  test("a missing lid binding leaves the skin without a lid rig", (): void => {
    const { input } = syntheticLids();
    const unbound: Float64Array = new Float64Array(input.upper.length);
    for (const shares of [
      { upper: unbound },
      { lower: unbound },
      { upper: unbound, lower: unbound },
    ])
      assert.equal(deriveHumanLidRig({ ...input, ...shares }), null);
  });

  test("a missing upper or lower binding leaves the other eye's complete rig intact", (): void => {
    const { input, lids } = syntheticLids();
    for (const missing of lids.sides) {
      const other: IHumanLidRig.ISide = lids.sides.find(
        (side: IHumanLidRig.ISide): boolean => side.eye !== missing.eye,
      )!;
      for (const band of ["upper", "lower"] as const) {
        const weights: Float64Array = input[band].slice();
        for (const v of missing.vertices) weights[v] = 0;
        const single: IHumanLidRig | null = deriveHumanLidRig({ ...input, [band]: weights });
        assert.ok(single !== null, `lost ${other.eye} without ${missing.eye}'s ${band} lid`);
        assert.deepEqual(
          single.helpers.map((helper: IHumanHelper): string => helper.bone),
          [other.upper, other.lower],
        );
        for (const v of other.vertices) {
          assert.ok(nclose(single.upper[v]!, lids.upper[v]!, 1e-12));
          assert.ok(nclose(single.lower[v]!, lids.lower[v]!, 1e-12));
        }
      }
    }
  });

  test("edges beside the pupil leave the columns and edges that meet leave the lids at rest", (): void => {
    const { input, lids, positions } = syntheticLids();
    const [side, other] = lids.sides;
    const at = (degrees: number): number => side!.vertices.find((v) =>
      Math.abs(AutoMovieGeometryMath.asin(Math.min(1, Math.max(-1, (positions[3 * v + 2]! - side!.centre[2]) / (RADIUS + 0.0002)))) * 180 / Math.PI - degrees) < 1 &&
      positions[3 * v + 1]! > side!.centre[1])!;
    const derive = (path: number[]): { rig: IHumanLidRig | null; notes: IAutoMovieConstructionDiagnostic[] } => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const margins: Map<number, [number[], number[]]> = new Map([[Math.sign(side!.centre[2]), [path, path]]]);
      return { rig: deriveHumanLidRig({ ...input, margins }, notes), notes };
    };
    const beside = derive([at(8), at(14)]);
    assert.deepEqual(beside.rig!.sides.map(({ contact, margins }) => [contact, margins]),
      lids.sides.map(({ contact }) => [contact, undefined]));
    assert.deepEqual(beside.notes.map(({ node, contract }) => [node, contract]),
      [[side!.eye, "the edges of the lids cross the pupil"]]);
    const closed = derive([at(-8), at(8)]);
    assert.deepEqual(closed.rig!.sides.map(({ eye }) => eye), [other!.eye]);
    assert.deepEqual(closed.notes.map(({ node, contract }) => [node, contract]),
      [[side!.eye, "the lids are apart at rest"]]);
  });

  test.each(Object.entries(EYES))("each lid helper turns about its globe centre, keeping every point's distance to it, %s eye", (_size, eye): void => {
    const { rig, lids, positions } = syntheticLids(eye);
    const skin: IHumanSkinPoser = skinOf(rig, lids);
    for (const side of lids.sides)
      for (const bone of [side.upper, side.lower]) {
        const index: number = skin.rest.findIndex((one: IAutoMovieResolvedBone): boolean => one.bone === bone);
        const rest: IAutoMovieResolvedBone = skin.rest[index]!;
        // As far as the lid turns while the other one rests.
        for (const share of [-1, -0.3, 0, 0.45, 1]) {
          const flexion: number = share * side.contact;
          const placed: IHumanPlacedRig = skin.place([{ coordinate: { of: bone, axis: "flexion" }, value: flexion }]);
          assert.ok(nclose(lidAngle(skin, placed, bone), flexion, 1e-12), `${bone} stops short of ${flexion}`);
          const posed: IAutoMovieResolvedBone = placed.bones[index]!;
          const turn: IAutoMovieQuaternion = multiply(posed.worldRotation, conjugate(rest.worldRotation));
          for (const v of side.vertices.filter((_, n: number): boolean => n % 97 === 0)) {
            const q: IAutoMovieVector3 = rotate(turn, {
              x: positions[3 * v]! - rest.worldPosition.x,
              y: positions[3 * v + 1]! - rest.worldPosition.y,
              z: positions[3 * v + 2]! - rest.worldPosition.z,
            });
            const moved: number = AutoMovieGeometryMath.hypot(
              posed.worldPosition.x + q.x - side.centre[0],
              posed.worldPosition.y + q.y - side.centre[1],
              posed.worldPosition.z + q.z - side.centre[2],
            );
            const before: number = AutoMovieGeometryMath.hypot(
              positions[3 * v]! - side.centre[0],
              positions[3 * v + 1]! - side.centre[1],
              positions[3 * v + 2]! - side.centre[2],
            );
            assert.ok(Math.abs(moved - before) < 1e-12, `${bone} at ${flexion} moves vertex ${v} off its sphere`);
          }
        }
      }
  });

  test.each([false, true])("the material margins fix closure in either order (reversed %s)", (reverse: boolean): void => {
    const { input, positions }: ReturnType<typeof syntheticLids> = syntheticLids();
    const margins: Map<number, [number[], number[]]> = new Map();
    for (const { centre } of input.eyes) {
      function point(lateral: number, degrees: number): number {
        const angle: number = degrees * Math.PI / 180;
        const r: number = RADIUS + 0.0002;
        const arc: number = r * Math.sqrt(1 - lateral * lateral);
        const v: number = positions.length / 3;
        positions.push(
          centre[0] + arc * AutoMovieGeometryMath.cos(angle),
          centre[1] + arc * AutoMovieGeometryMath.sin(angle),
          centre[2] + r * lateral,
        );
        return v;
      }
      const a: number = point(-0.6, 0);
      const b: number = point(0.6, 0);
      const top: number[] = [a, point(-0.4, 15), point(0.1, 15), b];
      const bottom: number[] = [a, point(0, -28), b];
      margins.set(Math.sign(centre[2]),
        reverse === (centre[2] > 0) ? [bottom, top] : [top, bottom],
      );
    }
    const upper: Float64Array = new Float64Array(positions.length / 3);
    const lower: Float64Array = new Float64Array(positions.length / 3);
    upper.set(input.upper);
    lower.set(input.lower);
    const result: IHumanLidRig | null = deriveHumanLidRig({ ...input, margins, upper, lower });
    assert.ok(result);
    assert.equal(result.sides.length, 2);
    for (const side of result.sides) {
      const paths: IHumanLidRig.ISide["margins"] = side.margins;
      assert.ok(paths);
      assert.ok(positions[3 * paths[0][1]! + 1]! > side.centre[1], `${side.eye} upper`);
      assert.ok(positions[3 * paths[1][1]! + 1]! < side.centre[1], `${side.eye} lower`);
      assert.ok(nclose(side.contact, 43, 1e-10), `${side.eye} contact ${side.contact} degrees`);
    }
  });

  test.each(Object.entries(EYES))("the contact is the fissure over the pupil and the margins over it take whole shares, %s eye", (_size, eye): void => {
    const { lids, positions } = syntheticLids(eye);
    for (const side of lids.sides) {
      assert.ok(
        Math.abs(side.contact - (eye.upper - eye.lower)) < 0.1,
        `${side.eye} contact ${side.contact}, fissure ${eye.upper - eye.lower}`,
      );
      for (const v of side.vertices) {
        const dz: number = positions[3 * v + 2]! - side.centre[2];
        const dy: number = positions[3 * v + 1]! - side.centre[1];
        const dx: number = positions[3 * v]! - side.centre[0];
        if (Math.abs(dz) > 1e-9) continue;
        const phi: number = Math.round((AutoMovieGeometryMath.atan2(dy, dx) * 180) / Math.PI);
        if (phi === eye.upper) assert.ok(Math.abs(lids.upper[v]! - 1) < 1e-2, `upper margin ${lids.upper[v]}`);
        if (phi === eye.lower) assert.ok(Math.abs(lids.lower[v]! - 1) < 1e-2, `lower margin ${lids.lower[v]}`);
      }
    }
  });

  test.each(Object.entries(EYES))("both lids follow the measured upward, downward, inward and outward shares, %s eye", (_size, eye): void => {
    const { rig, lids } = syntheticLids(eye);
    const skin: IHumanSkinPoser = skinOf(rig, lids);
    for (const side of lids.sides) {
      const mirror: number = side.eye === "leftEye" ? 1 : -1;
      // A ten-degree turn stays clear of the stops and isolates each sign
      // of the source axes. Horizontal turns mirror across the face.
      for (const [flexion, twist, upper, lower] of [
        [10, 0, 10, 3.2],
        [-10, 0, -10, -3.2],
        [0, 10, 0, 0],
        [0, -10, 0, 0],
      ] as const) {
        const placed: IHumanPlacedRig = skin.place(gazeOf(side.eye, flexion, mirror * twist));
        for (const [bone, expected] of [[side.upper, upper], [side.lower, lower]] as const)
          // Only floating-point roundoff separates the product from its decimal.
          assert.ok(nclose(lidAngle(skin, placed, bone), expected, 1e-12), bone);
      }
    }
  });

  /**
   * Exercise the band with and without a posterior edge beyond its reach.
   */
  test.each(["none", "points", "triangles"])("both eyes keep blink clearance with remote canthi on %s", (remote: string): void => {
    const { rig, lids, positions }: ReturnType<typeof syntheticLids> = syntheticLids();
    const indices: number[] = [];
    if (remote !== "none")
      for (const side of lids.sides) {
        // The port boundary can include a canthus beyond the conforming
        // band. Both margin paths still meet there at closure.
        const [x, y, z]: typeof side.centre = side.centre;
        const start: number = positions.length / 3;
        positions.push(x + RADIUS, y, z - RADIUS, x + RADIUS, y, z + RADIUS);
        const upper: number = side.vertices.find((v: number): boolean =>
          lids.upper[v]! > 0.99 && positions[3 * v + 2] === z,
        )!;
        const lower: number = side.vertices.find((v: number): boolean =>
          lids.lower[v]! > 0.99 && positions[3 * v + 2] === z,
        )!;
        assert.ok(Number.isInteger(upper) && Number.isInteger(lower));
        side.margins = [[start, upper, start + 1], [start, lower, start + 1]];
        if (remote === "triangles") {
          // Each canthus, the centre margin and its lateral neighbour
          // form a triangle of the lining on the synthetic sphere.
          indices.push(start, upper, upper - 1, start + 1, lower, lower + 1);
          const gap: number = Math.SQRT2 * RADIUS - side.radius(RADIUS, 0, RADIUS);
          side.vertices.push(start, start + 1);
          side.gaps = Float64Array.from([...side.gaps, gap, gap]);
          lids.upper = Float64Array.from([...lids.upper, 0, 0]);
          lids.lower = Float64Array.from([...lids.lower, 0, 0]);
        }
      }
    const rigOfSkin: IHumanSkinPoser = skinOf(rig, lids);
    const palette: string[] = [
      "head",
      ...lids.helpers.map((h: IHumanHelper): string => h.bone),
    ];
    const count: number = positions.length / 3;
    const coordinates: number[] = new Array<number>(positions.length).fill(0);
    for (const v of indices) coordinates[3 * v] = 1;
    const boneIndices: number[] = new Array<number>(4 * count).fill(0);
    const weights: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      lids, palette, boneIndices, weights,
      { positions, indices, coordinates, owners: ["head", "eye.pocket"] },
    );
    let stored: number = 0;
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      rig: lids,
      skin: rigOfSkin,
      positions,
      palette,
      boneIndices,
      weights,
      carried: [],
      gaze: humanGazeJoints(),
      // Store sparse shifts directly. These checks read positions only.
      shape: (
        shift: Float64Array,
        moved: readonly number[],
      ): ReturnType<ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>> => {
        ++stored;
        return {
          indices: [...moved],
          positions: moved.flatMap((v: number): number[] => [
            shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!,
          ]),
          normals: new Array<number>(3 * moved.length).fill(0),
        };
      },
    });
    assert.ok(stored > 0);
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        {
          positions, indices: null, normals: null, uvs: null, targets,
          skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
        },
        rigOfSkin.rest,
      );
    const read: ReturnType<typeof RigPose.prepareShapeWeights> =
      RigPose.prepareShapeWeights(targets, rigOfSkin.poser);
    const posed: Float64Array = new Float64Array(positions.length);
    for (const blink of [0, 0.25, 0.5, 0.75, 1]) {
      const placed: IHumanPlacedRig = rigOfSkin.place(
        ["eyeBlinkLeft", "eyeBlinkRight"].map((of) => ({ coordinate: { of }, value: blink })),
      );
      skin(placed.bones, posed, read(placed.posed));
      for (const side of lids.sides) {
        let drift: number = 0;
        side.vertices.forEach((v: number, n: number): void => {
          const x: number = posed[3 * v]! - side.centre[0];
          const y: number = posed[3 * v + 1]! - side.centre[1];
          const z: number = posed[3 * v + 2]! - side.centre[2];
          const gap: number = AutoMovieGeometryMath.hypot(x, y, z) - side.radius(x, y, z);
          assert.ok(gap >= 0, `${side.eye} enters the globe at blink ${blink}, vertex ${v}`);
          if (lids.upper[v]! + lids.lower[v]! > 0.5)
            drift = Math.max(drift, Math.abs(gap - side.gaps[n]!));
        });
        // The posterior band is allowed 0.05 mm of drift.
        assert.ok(drift <= 0.00005, `${side.eye} at blink ${blink} drifts ${drift * 1000} mm`);
      }
    }
  });

  /**
   * Bind the synthetic sheets with their channels carried by one skin vertex
   * beyond each lid, and read the skin at any gaze and channels.
   */
  function bindLids(
    fixture: ReturnType<typeof syntheticLids>,
    channels: readonly string[],
  ): (gaze: { readonly flexion?: number; readonly twist?: number }, open: readonly string[]) => {
    skin: Float64Array;
    bones: readonly IAutoMovieResolvedBone[];
    /** What each driven key weighs. */
    keys: [name: string, weight: number][];
  } {
    const { rig, lids }: ReturnType<typeof syntheticLids> = fixture;
    const positions: number[] = [...fixture.positions];
    const carried: IAutoMovieMeshMorphTarget[] = [];
    for (const { eye, centre: [x, y, z] } of lids.sides) {
      const far: number = positions.length / 3;
      positions.push(x, y + 5 * RADIUS, z);
      for (const channel of channels)
        carried.push({
          name: `${channel}${eye === "leftEye" ? "Left" : "Right"}`,
          indices: [far],
          positions: [0, 0.001, 0],
          normals: null,
        });
    }
    const count: number = positions.length / 3;
    const names: readonly string[] = [...new Set([
      ...lids.expressionJoints.map(({ channel }) => channel),
      ...carried.map(({ name }) => name),
    ])];
    const rigOfSkin: IHumanSkinPoser = skinOf(rig, lids, names);
    const palette: string[] = [
      "head",
      ...lids.helpers.map((h: IHumanHelper): string => h.bone),
    ];
    const boneIndices: number[] = new Array<number>(4 * count).fill(0);
    const weights: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      lids, palette, boneIndices, weights,
      { positions, indices: [], coordinates: new Array<number>(3 * count).fill(0), owners: ["head"] },
    );
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      rig: lids, skin: rigOfSkin, positions, palette, boneIndices, weights,
      carried, gaze: humanGazeJoints(),
      // Store sparse shifts directly. These checks read positions only.
      shape: (
        shift: Float64Array,
        moved: readonly number[],
      ): ReturnType<ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>> => ({
        indices: [...moved],
        positions: moved.flatMap((v: number): number[] => [
          shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!,
        ]),
        normals: new Array<number>(3 * moved.length).fill(0),
      }),
    });
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        {
          positions, indices: null, normals: null, uvs: null, targets,
          skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
        },
        rigOfSkin.rest,
      );
    const read: ReturnType<typeof RigPose.prepareShapeWeights> =
      RigPose.prepareShapeWeights(targets, rigOfSkin.poser);
    return ({ flexion = 0, twist = 0 }, open: readonly string[]) => {
      const { posed, bones }: IHumanPlacedRig = rigOfSkin.place([
        ...lids.sides.flatMap(({ eye }) => gazeOf(eye, flexion, twist)),
        ...names
          .filter((name) => open.some((start) => name.startsWith(start)))
          .map((of) => ({ coordinate: { of }, value: 1 })),
      ]);
      const active: number[] = read(posed);
      return {
        skin: skin(bones, new Float64Array(3 * count), active),
        bones,
        keys: targets.flatMap(({ name, weight }: IAutoMovieMeshMorphTarget, i: number): [string, number][] =>
          weight ? [[name, active[i]!]] : []),
      };
    };
  }

  test.each([
    ["a raised gaze", { flexion: -HUMAN_EYE_TURN.up }, ["eyeBlink"]],
    ["the widened eye", {}, ["eyeBlink", "eyeWide"]],
  ] as const)("a blink against %s lays the lids where the blink alone does", (_: string, gaze, open): void => {
    const fixture: ReturnType<typeof syntheticLids> = syntheticLids();
    // A true sphere, unlike the sampled globe, asks nothing of the lids as the eye turns.
    for (const side of fixture.lids.sides) {
      side.radius = (): number => RADIUS;
      side.gaps = new Float64Array(side.vertices.length).fill(0.0002);
    }
    const read: ReturnType<typeof bindLids> = bindLids(fixture, ["eyeBlink", "eyeWide"]);
    const alone: Float64Array = read({}, ["eyeBlink"]).skin;
    const mixed: Float64Array = read(gaze, open).skin;
    for (const side of fixture.lids.sides)
      for (const v of side.vertices)
        for (let axis: number = 0; axis < 3; ++axis)
          // Beyond the conforming band each of the two keys that the mixture
          // adds drops shifts under 0.01 mm.
          assert.ok(
            nclose(mixed[3 * v + axis]!, alone[3 * v + axis]!, 2e-5),
            `${side.eye} vertex ${v} axis ${axis}: ${mixed[3 * v + axis]} instead of ${alone[3 * v + axis]}`,
          );
  });

  // Openings of 29, 48 and 76 degrees over a globe of 12 mm, and of 40 over one of 8.5 mm.
  test.each([
    [6, 10, -19, RADIUS], [10, 17, -31, RADIUS], [16, 27, -49, RADIUS], [6, 14, -26, 0.0085],
  ])("a blink shuts a fissure %s mm high over the globe", (_height, upper, lower, radius): void => {
    const fixture: ReturnType<typeof syntheticLids> = syntheticLids({ radius, upper, lower });
    const { skin } = bindLids(fixture, ["eyeBlink"])({}, ["eyeBlink"]);
    for (const { eye, centre: [x, y, z], vertices } of fixture.lids.sides) {
      const edges: [upper: number, lower: number] = [Infinity, -Infinity];
      for (const v of vertices) {
        const [ahead, up, aside] = [skin[3 * v]! - x, skin[3 * v + 1]! - y, skin[3 * v + 2]! - z];
        assert.ok(AutoMovieGeometryMath.hypot(ahead, up, aside) >= radius * (AutoMovieGeometryMath.cos(Math.PI / 36) * AutoMovieGeometryMath.cos(Math.PI / 36)), `${eye} vertex ${v} lies in the globe`);
        if (fixture.positions[3 * v + 2] !== z) continue;
        const elevation: number = AutoMovieGeometryMath.atan2(up, ahead);
        if (fixture.positions[3 * v + 1]! > y) edges[0] = Math.min(edges[0], elevation);
        else edges[1] = Math.max(edges[1], elevation);
      }
      const gap: number = 1000 * radius * Math.abs(edges[0] - edges[1]);
      assert.ok(gap < 0.1, `${eye} leaves ${gap} mm open`);
    }
  });

  test("no key of the lids weighs anything at rest, and a blink starts none of the squint's", (): void => {
    const read: ReturnType<typeof bindLids> = bindLids(syntheticLids(), ["eyeBlink", "eyeSquint"]);
    const { keys } = read({}, []);
    assert.ok(keys.length > 0);
    assert.deepEqual(keys.filter(([, weight]): boolean => weight !== 0), []);
    const lower: [string, number][] = read({}, ["eyeBlink"]).keys
      .filter(([name]): boolean => /LowerLid_|eyeSquint/.test(name));
    assert.ok(lower.length > 0);
    assert.deepEqual(lower.filter(([, weight]): boolean => weight !== 0), []);
  });

  test.each([
    ["up", -HUMAN_EYE_TURN.up, 0],
    ["down", HUMAN_EYE_TURN.down, 0],
    ["to the left", 0, HUMAN_EYE_TURN.outer],
    ["to the right", 0, -HUMAN_EYE_TURN.outer],
  ] as const)("a gaze %s without a blink weighs none of the blink's keys on its way", (
    _: string, flexion: number, twist: number,
  ): void => {
    const read: ReturnType<typeof bindLids> = bindLids(syntheticLids(), ["eyeBlink"]);
    for (const share of [0.25, 0.5, 0.75, 1]) {
      const blinks: [string, number][] = read({ flexion: share * flexion, twist: share * twist }, []).keys
        .filter(([name]): boolean => name.includes("eyeBlink"));
      assert.ok(blinks.length > 0);
      // At the whole gaze the lid stands where the key starts, but for rounding.
      assert.deepEqual(blinks.filter(([, weight]): boolean => weight > 1e-12), [], `at ${share} of the gaze`);
    }
  });

  test.each(Object.entries(EYES))("a lowered inward gaze keeps the lids' clearance off a bulging cornea, %s eye", (_size, eye): void => {
    const fixture: ReturnType<typeof syntheticLids> = syntheticLids(eye);
    /** A cornea 1 mm proud at the gaze, falling to the sclera about 40 degrees off it. */
    const bulge = (cosine: number): number => eye.radius + 0.001 * AutoMovieGeometryMath.pow(Math.max(0, cosine), 8);
    for (const side of fixture.lids.sides) {
      side.radius = (x: number, y: number, z: number): number => bulge(x / AutoMovieGeometryMath.hypot(x, y, z));
      side.gaps = Float64Array.from(side.vertices, (v: number): number => {
        const [x, y, z]: AutoMovieVector3Tuple = [0, 1, 2].map(
          (axis: number): number => fixture.positions[3 * v + axis]! - side.centre[axis]!,
        ) as AutoMovieVector3Tuple;
        return AutoMovieGeometryMath.hypot(x, y, z) - side.radius(x, y, z);
      });
    }
    const read: ReturnType<typeof bindLids> = bindLids(fixture, []);
    for (const side of fixture.lids.sides) {
      const { skin, bones } = read(
        {
          flexion: HUMAN_EYE_TURN.down,
          twist: side.eye === "leftEye" ? -HUMAN_EYE_TURN.inner : HUMAN_EYE_TURN.inner,
        },
        [],
      );
      const rest: IAutoMovieResolvedBone = fixture.restBones.find(({ bone }): boolean => bone === side.eye)!;
      const turned: IAutoMovieResolvedBone = bones.find(({ bone }): boolean => bone === side.eye)!;
      const { x, y, z, w }: IAutoMovieQuaternion = rest.worldRotation;
      const gaze: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        turned.worldRotation,
        AutoMovieGeometryQuaternion.rotateVector({ x: -x, y: -y, z: -z, w }, { x: 1, y: 0, z: 0 }),
      );
      side.vertices.forEach((v: number, n: number): void => {
        const px: number = skin[3 * v]! - side.centre[0];
        const py: number = skin[3 * v + 1]! - side.centre[1];
        const pz: number = skin[3 * v + 2]! - side.centre[2];
        const reach: number = AutoMovieGeometryMath.hypot(px, py, pz);
        const gap: number = reach - bulge((px * gaze.x + py * gaze.y + pz * gaze.z) / reach);
        assert.ok(
          nclose(gap, side.gaps[n]!, 1e-9),
          `${side.eye} vertex ${v} stands ${gap * 1000} mm off the globe instead of ${side.gaps[n]! * 1000}`,
        );
      });
    }
  });

  test.each(Object.entries(EYES))("the lids close to the contact and stop there for any sum of channels and gaze, %s eye", (_size, eye): void => {
    const { rig, lids } = syntheticLids(eye);
    const skin: IHumanSkinPoser = skinOf(rig, lids);
    const channels: readonly string[] = [...new Set(lids.expressionJoints.map(({ channel }) => channel))];
    const levels: readonly number[] = [0, 0.5, 1];
    for (const side of lids.sides)
      for (const gaze of [-25, 0, 20, 35])
        for (const blink of levels)
          for (const squint of levels)
            for (const wide of levels)
              for (const cheek of levels) {
                const weight = (channel: string): number =>
                  channel.startsWith("eyeBlink")
                    ? blink
                    : channel.startsWith("eyeSquint")
                      ? squint
                      : channel.startsWith("cheekSquint")
                        ? cheek
                        : wide;
                const placed: IHumanPlacedRig = skin.place([
                  ...gazeOf(side.eye, gaze, 0),
                  ...channels.map((of) => ({ coordinate: { of }, value: weight(of) })),
                ]);
                const closing: number = lidAngle(skin, placed, side.upper) - lidAngle(skin, placed, side.lower);
                assert.ok(
                  closing <= side.contact + 1e-9,
                  `${side.eye} closes ${closing} past ${side.contact} at gaze ${gaze}, blink ${blink}, squint ${squint}, wide ${wide}, cheek ${cheek}`,
                );
                if (gaze === 0 && blink === 1 && squint === 0 && wide === 0 && cheek === 0)
                  assert.ok(
                    Math.abs(closing - side.contact) < 1e-9,
                    `${side.eye} blink closes ${closing}, contact ${side.contact}`,
                  );
              }
  });

  test("the lids and the gaze make a rig that a model may state", (): void => {
    const { rig, lids } = syntheticLids();
    const report: ReturnType<typeof Validation.validateModel> = Validation.validateModel({ model: {
      id: "lids", name: null, origin: "generated", parts: [], rig: rigOf(rig, lids), body: null, materials: [], asset: null,
    } });
    const errors: readonly IAutoMovieConstraintError[] = report.success ? [] : report.errors;
    assert.deepEqual(errors.filter(({ path }) => path.startsWith("$input.rig")).map(({ path, reason }) => `${path}: ${reason}`), []);
  });

  test.each(Object.entries(EYES))("a widened eye gives way as it blinks, %s eye", (_size, eye): void => {
    const { rig, lids } = syntheticLids(eye);
    const skin: IHumanSkinPoser = skinOf(rig, lids);
    const { eyeBlink, eyeWide } = HUMAN_FACE_MOTIONS;
    for (const { upper, contact } of lids.sides)
      for (const blink of [0, 0.5, 1])
        for (const wide of [0, 0.5, 1]) {
          const suffix: string = upper.startsWith("left") ? "Left" : "Right";
          const stood: number = lidAngle(skin, skin.place([
            { coordinate: { of: `eyeBlink${suffix}` }, value: blink }, { coordinate: { of: `eyeWide${suffix}` }, value: wide },
          ]), upper);
          const asked: number = contact * (eyeBlink!.lids!.upper * blink + eyeWide!.lids!.upper * wide * (1 - blink));
          assert.ok(nclose(stood, asked, 1e-9), `${upper} at ${stood} for ${asked}, blink ${blink}, wide ${wide}`);
        }
  });

  test.each(Object.entries(EYES))("vertices far from the eye change nothing in its lids, %s eye", (_size, { radius }): void => {
    const centre: AutoMovieVector3Tuple = [0.08, 1.58, 0.032];
    const globe: number[] = Array.from({ length: 17 }, (_, i): number[] => {
      const angle: number = (Math.PI * i) / 16;
      return [radius * AutoMovieGeometryMath.cos(angle), radius * AutoMovieGeometryMath.sin(angle), 0];
    }).flat();
    // Two columns of an upper and a lower margin, half a millimetre off the globe.
    const elevation: number = 0.35;
    const forward: number = (radius + 0.0005) * AutoMovieGeometryMath.cos(elevation);
    const rise: number = (radius + 0.0005) * AutoMovieGeometryMath.sin(elevation);
    const derive = (distant: number): IHumanLidRig => {
      const positions: number[] = [0, 0.001].flatMap((aside) => [rise, -rise].flatMap(
        (height) => [centre[0] + forward, centre[1] + height, centre[2] + aside],
      ));
      for (let k: number = 0; k < distant; ++k)
        positions.push(0.08, 1.0 - k * 0.005, centre[2] + 0.2 + k * 0.001);
      const upper: Float64Array = new Float64Array(positions.length / 3);
      const lower: Float64Array = new Float64Array(positions.length / 3);
      upper[0] = 1;
      upper[2] = 1;
      lower[1] = 1;
      lower[3] = 1;
      const rest: IAutoMovieTransform = {
        translation: { x: centre[0], y: centre[1], z: centre[2] },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const rig: IHumanLidRig | null = deriveHumanLidRig({
        positions, upper, lower, eyes: [{ bone: "leftEye", rest, centre, globe }],
      });
      assert.ok(rig !== null);
      return rig;
    };
    const [alone, among] = [derive(0), derive(100)];
    assert.deepEqual([...alone.sides[0]!.vertices], [0, 1, 2, 3]);
    assert.deepEqual([...among.sides[0]!.vertices], [0, 1, 2, 3]);
    assert.deepEqual(among.sides[0]!.gaps, alone.sides[0]!.gaps);
    assert.equal(among.sides[0]!.contact, alone.sides[0]!.contact);
    assert.deepEqual(among.helpers, alone.helpers);
    for (const band of ["upper", "lower"] as const)
      assert.deepEqual(among[band].slice(0, 4), alone[band].slice(0, 4));
  });

  test("an indexed orbital attachment stays on its lid beyond the radial search", (): void => {
    const { input } = syntheticLids();
    const eye = input.eyes[0]!;
    const positions = Array.from(input.positions);
    const vertex = positions.length / 3;
    positions.push(eye.centre[0] + 0.022, eye.centre[1] + 0.012, eye.centre[2]);
    const rig = deriveHumanLidRig({
      ...input,
      positions,
      upper: Float64Array.from([...input.upper, 0]),
      lower: Float64Array.from([...input.lower, 0]),
      influence: new Map([[vertex, 0]]),
    });
    assert.ok(rig?.sides.find((side) => side.eye === eye.bone)?.vertices.includes(vertex));
  });

  test.each(Object.entries(EYES))("a globe's radius follows its section and keeps what it was given, %s eye", (_size, { radius }): void => {
    // A section with a cornea that stands proud of the sclera by a twelfth of its radius.
    const front: number = (13 / 12) * radius;
    const globe: number[] = [front, 0, 0, 0, radius, 0, 0, 0, radius, -radius, 0, 0];
    const read: IHumanGlobeRadius = prepareHumanGlobeRadius(globe);
    globe.fill(0);
    // An oblique ray meets the chord between two points of the section.
    for (const [direction, expected] of [
      [[-1, 0, 0], radius],
      [[1, 0, 0], front],
      [[0, 1, 0], radius],
      [[0, 0, -1], radius],
      [[1, 1, 0], Math.SQRT2 / (1 / front + 1 / radius)],
      [[-1, 0, 1], radius / Math.SQRT2],
      [[1, 0, 0], front],
    ] satisfies [AutoMovieVector3Tuple, number][])
      assert.ok(nclose(read(...direction), expected, 1e-12), `${direction.join(", ")}: ${read(...direction)} for ${expected}`);
  });

  test("posed margin meeting closes the seam under carried/common shifts at closure 1 and stays smooth at closure 0.5", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const { stations, front }: typeof HUMAN_LID_RING = HUMAN_LID_RING;
    const across: readonly number[] = [0, 0.5, 1, 3];
    const positions: number[] = [];
    const coordinates: number[] = [];
    const indices: number[] = [];
    const points: AutoMovieVector3Tuple[] = [];
    const gapsAll: number[] = [];
    const vertices: number[] = [];
    const outerRim: number[] = [];
    const addPoint = (
      p: AutoMovieVector3Tuple,
      gap: number,
      ownerIdx: number,
      station: number,
      acrossPart: number,
      inSide: boolean,
    ): number => {
      const v: number = points.length;
      points.push(p);
      positions.push(p[0], p[1], p[2]);
      coordinates.push(ownerIdx, station, 2 * Math.PI * front * acrossPart);
      gapsAll.push(gap);
      if (inSide) vertices.push(v);
      return v;
    };
    const ringGrid: number[][] = [];
    for (let s: number = 0; s < stations; ++s) {
      const angle: number = (2 * Math.PI * (s + 0.5)) / stations;
      const rowVerts: number[] = [];
      across.forEach((part: number, row: number): void => {
        const latitude: number = -0.75 * AutoMovieGeometryMath.cos(angle) * (1 + 0.08 * part);
        const elevation: number = -0.35 * AutoMovieGeometryMath.sin(angle) * (1 + 0.25 * part);
        const gap: number = 0.0003 + 0.0018 * Math.min(1, part);
        const r: number = RADIUS + gap;
        const p: AutoMovieVector3Tuple = [
          r * AutoMovieGeometryMath.cos(latitude) * AutoMovieGeometryMath.cos(elevation),
          r * AutoMovieGeometryMath.cos(latitude) * AutoMovieGeometryMath.sin(elevation),
          r * AutoMovieGeometryMath.sin(latitude),
        ];
        const v: number = addPoint(p, gap, row === 0 ? 0 : 1, s, part, row < across.length - 1);
        rowVerts.push(v);
        if (row === across.length - 1) outerRim.push(v);
      });
      ringGrid.push(rowVerts);
    }
    for (let s: number = 0; s < stations; ++s) {
      const nextS: number = (s + 1) % stations;
      for (let row: number = 1; row < across.length; ++row) {
        const a: number = ringGrid[s]![row - 1]!;
        const b: number = ringGrid[s]![row]!;
        const c: number = ringGrid[nextS]![row]!;
        const d: number = ringGrid[nextS]![row - 1]!;
        indices.push(a, b, c, a, c, d);
      }
    }
    // Shared outer and inner canthus vertices on the posterior margin.
    const canthusR: number = RADIUS + 0.0003;
    const outerCanthus: number = addPoint(
      [canthusR * AutoMovieGeometryMath.cos(-0.75), 0, canthusR * AutoMovieGeometryMath.sin(-0.75)],
      0.0003, 0, 0, 0, true,
    );
    const innerCanthus: number = addPoint(
      [canthusR * AutoMovieGeometryMath.cos(0.75), 0, canthusR * AutoMovieGeometryMath.sin(0.75)],
      0.0003, 0, stations / 2, 0, true,
    );
    // Disconnected eyelid vertex inside `outside` but omitted from `face` (cheek.row < 0)
    // and omitted from `samples`, guarding against missing `closed.get(v)` lookups.
    const orphan: number = addPoint(
      [canthusR + 0.002, 0.004, 0],
      0.0023, 1, 10, 0.5, true,
    );
    const lowerPath: number[] = [outerCanthus];
    for (let s: number = 0; s < stations / 2; ++s) lowerPath.push(ringGrid[s]![0]!);
    lowerPath.push(innerCanthus);
    const upperPath: number[] = [outerCanthus];
    for (let s: number = stations - 1; s >= stations / 2; --s) upperPath.push(ringGrid[s]![0]!);
    upperPath.push(innerCanthus);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      contact: 0.7 * 180 / Math.PI,
      margins: [upperPath, lowerPath],
      vertices,
      gaps: Float64Array.from(vertices, (v: number): number => gapsAll[v]!),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(side, {
      positions,
      indices,
      coordinates,
      owners: ["eye.pocket", "eyelid.left"],
    });
    assert.ok(surface);
    assert.equal(surface.vertices.has(orphan), false);

    const { upper, lower } = HUMAN_FACE_MOTIONS.eyeBlink!.lids!;
    const blink: number = upper / (upper + lower);
    const blinkPitch: number = (blink - 0.5) * side.contact * Math.PI / 180;
    const run = (
      closure: number,
      common: number,
      carried: ReadonlyMap<number, IHumanLidShift>,
    ): Map<number, IHumanLidSample> => {
      const samples: Map<number, IHumanLidSample> = new Map();
      // Omit `orphan` from `samples` to match callers that only populate `surface.vertices`.
      for (const v of surface.vertices) {
        const p: AutoMovieVector3Tuple = points[v]!;
        samples.set(v, {
          point: [...p],
          posed: [...p],
          gap: gapsAll[v]!,
          upper: 0,
          lower: 0,
          conform: 0,
        });
      }
      surface.project(samples, side.radius, closure, closure * blinkPitch + common, carried);
      return samples;
    };

    const squint: Map<number, IHumanLidShift> = new Map(
      outerRim.map((v: number): [number, IHumanLidShift] => [
        v,
        { position: [0, 0.002, 0], normal: [0, 0, 0] },
      ]),
    );
    // 1. At full closure with carried squint and common gaze pitch, upper and lower
    //    front-margin partners meet cleanly at the posed seam (and orphan never throws).
    const closedSquint = run(1, -0.1, squint);
    for (let s: number = 0; s < stations / 2; ++s) {
      const lo: AutoMovieVector3Tuple = closedSquint.get(ringGrid[s]![2]!)!.point;
      const hi: AutoMovieVector3Tuple = closedSquint.get(ringGrid[stations - 1 - s]![2]!)!.point;
      const gapMm: number = 1000 * AutoMovieGeometryMath.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
      assert.ok(gapMm < 1e-3, `station ${s} left ${gapMm} mm front margin gap at closure 1`);
    }

    // 2. At partial closure (0.5), crossing |common| = 1e-6 or carried.size > 0
    //    produces no discontinuity or pull toward the closed seam.
    const halfBase = run(0.5, 0, new Map());
    const halfTinyCommon = run(0.5, 1e-5, new Map());
    const halfTinyCarried = run(
      0.5,
      0,
      new Map([[outerRim[0]!, { position: [0, 1e-7, 0], normal: [0, 0, 0] }]]),
    );
    for (let s: number = 0; s < stations; ++s) {
      const v: number = ringGrid[s]![2]!;
      const p0: AutoMovieVector3Tuple = halfBase.get(v)!.point;
      const pCommon: AutoMovieVector3Tuple = halfTinyCommon.get(v)!.point;
      const pCarried: AutoMovieVector3Tuple = halfTinyCarried.get(v)!.point;
      assert.ok(
        AutoMovieGeometryMath.hypot(pCommon[0] - p0[0], pCommon[1] - p0[1], pCommon[2] - p0[2]) < 1e-5,
        `discontinuity across |common| = 1e-6 at station ${s}`,
      );
      assert.ok(
        AutoMovieGeometryMath.hypot(pCarried[0] - p0[0], pCarried[1] - p0[1], pCarried[2] - p0[2]) < 1e-6,
        `partial-closure distortion when carried.size > 0 at station ${s}`,
      );
    }

    // 3. At partial closure (0.5) with full squint raise, the front aperture remains
    //    smoothly open (~half the rest opening) rather than collapsing to the closed seam.
    const halfSquint = run(0.5, -0.05, squint);
    const midLower: number = ringGrid[10]![2]!;
    const midUpper: number = ringGrid[stations - 1 - 10]![2]!;
    const restOpen: number = points[midUpper]![1] - points[midLower]![1];
    const halfOpen: number = halfSquint.get(midUpper)!.point[1] - halfSquint.get(midLower)!.point[1];
    assert.ok(
      halfOpen > 0.35 * restOpen && halfOpen < 0.75 * restOpen,
      `expected half-blink opening in (35%, 75%) of rest (${restOpen}), got ${halfOpen}`,
    );
  });

  test("bounds chord clearance bisection at the minimization tolerance instead of recursing to float64 ULP", (): void => {
    const r: number = RADIUS;
    const gap: number = 0.0002;
    const targetR: number = r + gap;
    // Chord of length ~0.2 mm tangent to the clearance sphere at its midpoint, with a
    // conservative bound slightly looser than the exact sphere so `clears` must bisect.
    const halfAngle: number = 0.008;
    const restA: AutoMovieVector3Tuple = [
      targetR * AutoMovieGeometryMath.cos(halfAngle),
      targetR * AutoMovieGeometryMath.sin(halfAngle),
      0,
    ];
    const restB: AutoMovieVector3Tuple = [
      targetR * AutoMovieGeometryMath.cos(halfAngle),
      -targetR * AutoMovieGeometryMath.sin(halfAngle),
      0,
    ];
    const restC: AutoMovieVector3Tuple = [targetR + 0.005, 0, 0.005];
    let surfaceCalls: number = 0;
    const radius: IHumanGlobeRadius = Object.assign(
      (x: number, y: number, z: number): number => {
        ++surfaceCalls;
        return r + 0 * (x + y + z);
      },
      {
        bound: {
          maxRadius: r + 0.0005,
          maxAlongSegment: (): number => r + 0.0001,
        },
      },
    );
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    [restA, restB, restC].forEach((p, v): void => {
      const g: number = AutoMovieGeometryMath.hypot(...p) - r;
      points.set(v, { rest: p, gap: g, turn: [0, 0, 0], lift: 0 });
      samples.set(v, { point: [...p], posed: [...p], gap: g, upper: 0, lower: 0, conform: 1 });
    });
    const project = prepareHumanLidChords(points, [0, 1, 2], new Set([0, 2]), radius);
    const restCalls: number = surfaceCalls;
    surfaceCalls = 0;
    project(samples, radius);
    const projectCalls: number = surfaceCalls;
    assert.ok(restCalls < 50, `rest clearance calls blew up: ${restCalls}`);
    assert.ok(projectCalls < 50, `project clearance calls blew up: ${projectCalls}`);

    // Positive control: unbounded ULP bisection on the same chord descends all
    // 53 binary64 mantissa bits (`>= 50` midpoints) before even reaching Brent's `nearest`.
    let ulpCalls: number = 0;
    const cap: number = 2_000;
    function unboundedClears(
      ax: number, ay: number, az: number, bx: number, by: number, bz: number, floor: number,
    ): boolean {
      if (ulpCalls >= cap) return false;
      const dx: number = bx - ax;
      const dy: number = by - ay;
      const dz: number = bz - az;
      const len2: number = dx * dx + dy * dy + dz * dz;
      const raw: number = len2 > 0 ? -(ax * dx + ay * dy + az * dz) / len2 : 0;
      const t: number = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
      const nearestR: number = AutoMovieGeometryMath.hypot(ax + t * dx, ay + t * dy, az + t * dz);
      if (nearestR - (r + 0.0001) >= floor) return true;
      const x: number = 0.5 * (ax + bx);
      const y: number = 0.5 * (ay + by);
      const z: number = 0.5 * (az + bz);
      if ((x === ax && y === ay && z === az) || (x === bx && y === by && z === bz)) return false;
      ++ulpCalls;
      if (AutoMovieGeometryMath.hypot(x, y, z) - r < floor) return false;
      return unboundedClears(ax, ay, az, x, y, z, floor) && unboundedClears(x, y, z, bx, by, bz, floor);
    }
    const chordMin: number = AutoMovieGeometryMath.hypot(restA[0], 0, 0) - r;
    unboundedClears(restA[0], restA[1], restA[2], restB[0], restB[1], restB[2], chordMin - 1e-9);
    assert.ok(ulpCalls >= 50 && projectCalls < ulpCalls, `expected ULP depth >= 50 (${ulpCalls}) > projectCalls (${projectCalls})`);
  });

  test("resolves interior chord clearance at micrometre tolerance with fewer Brent evaluations than nanometre tolerance", (): void => {
    const r: number = RADIUS;
    const gap: number = 0.0006;
    const targetR: number = r + gap;
    // Asymmetric 4 mm chord crossing a realistic corneal limbus bend where
    // the cornea rises past the sclera (non-quadratic C0 slope kink).
    const restA: AutoMovieVector3Tuple = [targetR, 0.0022, 0];
    const restB: AutoMovieVector3Tuple = [targetR, -0.0018, 0];
    const restC: AutoMovieVector3Tuple = [targetR + 0.005, 0, 0.005];
    const corneaAt = (x: number, y: number, z: number): number => {
      const len: number = AutoMovieGeometryMath.hypot(x, y, z);
      const bulge: number = 0.0003 * Math.max(0, 1 - Math.abs(y / len) / 0.08);
      return r + bulge;
    };
    let fastCalls: number = 0;
    const radius: IHumanGlobeRadius = (x: number, y: number, z: number): number => {
      ++fastCalls;
      return corneaAt(x, y, z);
    };
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    [restA, restB, restC].forEach((p, v): void => {
      const g: number = AutoMovieGeometryMath.hypot(...p) - corneaAt(...p);
      points.set(v, { rest: p, gap: g, turn: [0, 0, 0], lift: 0 });
      samples.set(v, { point: [...p], posed: [...p], gap: g, upper: 0, lower: 0, conform: 1 });
    });
    const project = prepareHumanLidChords(points, [0, 1, 2], new Set([0, 2]), radius);
    // Push the free vertex inward so projection must solve the interior minimum over the limbus.
    samples.get(1)!.point[0] = r - 0.0005;
    fastCalls = 0;
    project(samples, radius);
    const projected: AutoMovieVector3Tuple = samples.get(1)!.point;
    const length: number = AutoMovieGeometryMath.hypot(
      restA[0] - projected[0], restA[1] - projected[1], restA[2] - projected[2],
    );
    // Positive control: old nanometre tolerance (4.7e-6 / length) requires more Brent evaluations
    // across the limbus bend while agreeing well within `HUMAN_SKIN_ACCURACY / 10`.
    let oldCalls: number = 0;
    const oldMin = AutoMovieGeometryMath.bracketedMinimum(
      (t: number): number => {
        ++oldCalls;
        const u: number = 1 - t;
        const x: number = u * restA[0] + t * projected[0];
        const y: number = u * restA[1] + t * projected[1];
        const z: number = u * restA[2] + t * projected[2];
        return AutoMovieGeometryMath.hypot(x, y, z) - corneaAt(x, y, z);
      },
      0,
      1,
      4.7e-6 / length,
    );
    let newCalls: number = 0;
    const newMin = AutoMovieGeometryMath.bracketedMinimum(
      (t: number): number => {
        ++newCalls;
        const u: number = 1 - t;
        const x: number = u * restA[0] + t * projected[0];
        const y: number = u * restA[1] + t * projected[1];
        const z: number = u * restA[2] + t * projected[2];
        return AutoMovieGeometryMath.hypot(x, y, z) - corneaAt(x, y, z);
      },
      0,
      1,
      1.5e-4 / length,
    );
    assert.ok(newCalls < oldCalls, `expected fewer Brent calls at 1.5e-4 m (${newCalls}) than 4.7e-6 m (${oldCalls})`);
    // Error stays more than 10x finer than `HUMAN_SKIN_ACCURACY` (0.1 mm) and strictly outside the globe.
    assert.ok(
      Math.abs(newMin.value - oldMin.value) < HUMAN_SKIN_ACCURACY / 10,
      `clearance diff ${Math.abs(newMin.value - oldMin.value)}`,
    );
    assert.ok(oldMin.value > 0, `projected chord entered globe: ${oldMin.value}`);
    assert.ok(fastCalls < 60, `projection took ${fastCalls} surface calls`);
  });

  test("scans full-body positions once across both eyes instead of once per eye", (): void => {
    const { input, lids: baseline } = syntheticLids();
    const lidVertexCount: number = input.positions.length / 3;
    const distantCount: number = 2_000;
    const paddedPositions: number[] = Array.from(input.positions);
    for (let i: number = 0; i < distantCount; ++i)
      paddedPositions.push(-0.5, 0.5, i % 2 === 0 ? 0.25 : -0.25);
    const paddedUpper: Float64Array = new Float64Array(lidVertexCount + distantCount);
    paddedUpper.set(input.upper);
    const paddedLower: Float64Array = new Float64Array(lidVertexCount + distantCount);
    paddedLower.set(input.lower);

    let distantReads: number = 0;
    const distantStart: number = 3 * lidVertexCount;
    const proxiedPositions: number[] = new Proxy(paddedPositions, {
      get(target, prop, receiver) {
        if (typeof prop === "string") {
          const idx: number = Number(prop);
          if (idx >= distantStart) ++distantReads;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const derived = deriveHumanLidRig({
      ...input,
      positions: proxiedPositions,
      upper: paddedUpper,
      lower: paddedLower,
    });
    assert.ok(derived !== null);
    assert.equal(derived.sides.length, baseline.sides.length);
    for (let s: number = 0; s < baseline.sides.length; ++s) {
      assert.deepEqual(derived.sides[s]!.vertices, baseline.sides[s]!.vertices);
      assert.equal(derived.sides[s]!.contact, baseline.sides[s]!.contact);
    }
    // Single pass reads only the z coordinate of each distant body vertex once across both eyes.
    assert.equal(distantReads, distantCount);
    // Positive control: a per-eye body scan reads every distant vertex once per eye (2x).
    assert.ok(distantReads < input.eyes.length * distantCount);
  });
});

function rotate(q: IAutoMovieQuaternion, p: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * p.z - q.z * p.y);
  const ty: number = 2 * (q.z * p.x - q.x * p.z);
  const tz: number = 2 * (q.x * p.y - q.y * p.x);
  return {
    x: p.x + q.w * tx + (q.y * tz - q.z * ty),
    y: p.y + q.w * ty + (q.z * tx - q.x * tz),
    z: p.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}
