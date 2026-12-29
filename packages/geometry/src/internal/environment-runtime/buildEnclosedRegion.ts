import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { environmentFrame } from "./environmentFrame";
import { joinRegionFaces } from "./joinRegionFaces";
import { measureFaceArea3d } from "./measureFaceArea3d";
import { measureRegionVolume } from "./measureRegionVolume";

const EPS: number = 1e-12;

/**
 * Compile one standalone enclosed (or partially open) region from extruded outlines,
 * swept path sections, and optional moving or unclosed sides (#8812).
 *
 * Produces inward-facing `IRoomFace[]` compatible with `roomFaces`, `roomViews`
 * and acoustic consumers (`measureRoomAcoustics`), plus explicit `openSides` with
 * exact open widths, moving-wall gap measurements, and world bounds.
 */
export function buildEnclosedRegion(props: {
  readonly spaceId: string;
  readonly path: readonly [string, ...string[]];
  readonly declarationIndex: number;
  readonly frame?: IAutoMovieRigidTransform;
  readonly spec: Omit<IAutoMovieEnvironmentEnclosed, "type">;
}): {
  readonly record: IEnvironmentRegionRecord;
  readonly movingGaps: Readonly<Record<string, number>>;
} {
  const frame: IAutoMovieRigidTransform =
    props.frame ?? props.spec.frame ?? environmentFrame();
  const toWorld = preparePoint(frame);
  const toWorldDir = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(frame.rotation, v);

  const extrudeFaces: IRoomFace[] = [];
  const sweepFaces: IRoomFace[] = [];
  let faces: IRoomFace[] = extrudeFaces;
  const openSides: IRoomOpenSide[] = [];
  const movingGaps: Record<string, number> = {};

  const sideByEdge = new Map<
    number,
    IAutoMovieEnvironmentEnclosed.ISide
  >();
  for (const side of props.spec.sides ?? []) {
    if (side.edgeIndex !== undefined) sideByEdge.set(side.edgeIndex, side);
    if (side.travel !== undefined) {
      const f: number = Math.max(0, Math.min(1, side.travel.fraction));
      const gap: number =
        side.travel.start + (side.travel.end - side.travel.start) * f;
      movingGaps[side.id] = gap;
      if (gap > EPS && side.edgeIndex === undefined) {
        openSides.push({ id: side.id, width: gap });
      }
    } else if (
      side.openWidth !== undefined &&
      side.openWidth > EPS &&
      side.edgeIndex === undefined
    ) {
      openSides.push({ id: side.id, width: side.openWidth });
    }
  }

  let planOuter: readonly IAutoMovieVector2[] | undefined;
  let planHoles: readonly (readonly IAutoMovieVector2[])[] | undefined;
  let yRange: readonly [number, number] | undefined;

  if (props.spec.extrude) {
    const ext = props.spec.extrude;
    const baseY: number = ext.base ?? 0;
    const topY: number = baseY + ext.height;
    const { outer, holes } = extractPlanRings(ext.outline);
    planOuter = outer;
    planHoles = holes;
    yRange = [baseY, topY];

    const floorMat = ext.floor?.material ?? null;
    const ceilMat = ext.ceiling?.material ?? ext.wall?.material ?? floorMat;
    const wallMat = ext.wall?.material ?? floorMat;

    // Floor face: normal = +Y
    const floorRingLocal: IAutoMovieVector3[] = outer.map((p) => ({
      x: p.x,
      y: baseY,
      z: p.y,
    }));
    const floorHolesLocal: IAutoMovieVector3[][] = holes.map((h) =>
      h.map((p) => ({ x: p.x, y: baseY, z: p.y })),
    );
    faces.push(
      makeWorldFace(
        `${props.path.join("/")}/floor`,
        "floor",
        { x: 0, y: 1, z: 0 },
        floorRingLocal,
        floorHolesLocal,
        floorMat,
        toWorld,
        toWorldDir,
      ),
    );

    if (!ext.openTop) {
      const ceilRingLocal: IAutoMovieVector3[] = outer.map((p) => ({
        x: p.x,
        y: topY,
        z: p.y,
      }));
      const ceilHolesLocal: IAutoMovieVector3[][] = holes.map((h) =>
        h.map((p) => ({ x: p.x, y: topY, z: p.y })),
      );
      faces.push(
        makeWorldFace(
          `${props.path.join("/")}/ceiling`,
          "ceiling",
          { x: 0, y: -1, z: 0 },
          ceilRingLocal,
          ceilHolesLocal,
          ceilMat,
          toWorld,
          toWorldDir,
        ),
      );
    } else {
      const spanX: number =
        Math.max(...outer.map((p) => p.x)) - Math.min(...outer.map((p) => p.x));
      openSides.push({
        id: "top",
        width: spanX,
        outline: outer.map((p) => toWorld({ x: p.x, y: topY, z: p.y })),
      });
    }

    // Outer wall faces
    for (let i = 0; i < outer.length; ++i) {
      const a: IAutoMovieVector2 = outer[i]!;
      const b: IAutoMovieVector2 = outer[(i + 1) % outer.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.y - a.y;
      const edgeLen: number = hypotBinary64(dx, dz);
      if (edgeLen <= EPS) continue;

      // For CCW ring in (x, z) with positive area (x*z' - z*x' > 0), inward normal is (-dz, dx) / len.
      const normalLocal: IAutoMovieVector3 = {
        x: -dz / edgeLen,
        y: 0,
        z: dx / edgeLen,
      };
      const sideSpec = sideByEdge.get(i);
      const faceMat = sideSpec?.finish?.material ?? wallMat;
      const openW: number =
        sideSpec?.travel !== undefined
          ? Math.max(0, movingGaps[sideSpec.id] ?? 0)
          : (sideSpec?.openWidth ?? 0);

      if (openW > EPS) {
        const clampedOpen: number = Math.min(openW, edgeLen);
        const closedLen: number = edgeLen - clampedOpen;
        const ux: number = dx / edgeLen;
        const uz: number = dz / edgeLen;
        const openStart: number = closedLen * 0.5;
        const openEnd: number = openStart + clampedOpen;

        const openOutlineWorld: IAutoMovieVector3[] = [
          toWorld({ x: a.x + ux * openStart, y: baseY, z: a.y + uz * openStart }),
          toWorld({ x: a.x + ux * openEnd, y: baseY, z: a.y + uz * openEnd }),
          toWorld({ x: a.x + ux * openEnd, y: topY, z: a.y + uz * openEnd }),
          toWorld({ x: a.x + ux * openStart, y: topY, z: a.y + uz * openStart }),
        ];
        openSides.push({
          id: sideSpec!.id,
          width: openW,
          outline: openOutlineWorld,
        });

        // Emit closed jamb strips beside the open gap if any remain; never fabricate a wall across the open gap.
        if (openStart > EPS) {
          const pMid: IAutoMovieVector2 = {
            x: a.x + ux * openStart,
            y: a.y + uz * openStart,
          };
          faces.push(
            makeWorldFace(
              `${props.path.join("/")}/walls/${i}/left`,
              "wall",
              normalLocal,
              [
                { x: a.x, y: baseY, z: a.y },
                { x: pMid.x, y: baseY, z: pMid.y },
                { x: pMid.x, y: topY, z: pMid.y },
                { x: a.x, y: topY, z: a.y },
              ],
              [],
              faceMat,
              toWorld,
              toWorldDir,
            ),
          );
        }
        if (edgeLen - openEnd > EPS) {
          const pMid: IAutoMovieVector2 = {
            x: a.x + ux * openEnd,
            y: a.y + uz * openEnd,
          };
          faces.push(
            makeWorldFace(
              `${props.path.join("/")}/walls/${i}/right`,
              "wall",
              normalLocal,
              [
                { x: pMid.x, y: baseY, z: pMid.y },
                { x: b.x, y: baseY, z: b.y },
                { x: b.x, y: topY, z: b.y },
                { x: pMid.x, y: topY, z: pMid.y },
              ],
              [],
              faceMat,
              toWorld,
              toWorldDir,
            ),
          );
        }
        continue;
      }

      faces.push(
        makeWorldFace(
          `${props.path.join("/")}/walls/${i}`,
          "wall",
          normalLocal,
          [
            { x: a.x, y: baseY, z: a.y },
            { x: b.x, y: baseY, z: b.y },
            { x: b.x, y: topY, z: b.y },
            { x: a.x, y: topY, z: a.y },
          ],
          [],
          faceMat,
          toWorld,
          toWorldDir,
        ),
      );
    }

    // Hole pillar wall faces
    for (let hIdx = 0; hIdx < holes.length; ++hIdx) {
      const hole = holes[hIdx]!;
      for (let i = 0; i < hole.length; ++i) {
        const a: IAutoMovieVector2 = hole[i]!;
        const b: IAutoMovieVector2 = hole[(i + 1) % hole.length]!;
        const dx: number = b.x - a.x;
        const dz: number = b.y - a.y;
        const edgeLen: number = hypotBinary64(dx, dz);
        if (edgeLen <= EPS) continue;
        // Holes are oriented CW, so inward-to-room normal is also (-dz, dx) / len.
        const normalLocal: IAutoMovieVector3 = {
          x: -dz / edgeLen,
          y: 0,
          z: dx / edgeLen,
        };
        faces.push(
          makeWorldFace(
            `${props.path.join("/")}/holes/${hIdx}/${i}`,
            "wall",
            normalLocal,
            [
              { x: a.x, y: baseY, z: a.y },
              { x: b.x, y: baseY, z: b.y },
              { x: b.x, y: topY, z: b.y },
              { x: a.x, y: topY, z: a.y },
            ],
            [],
            wallMat,
            toWorld,
            toWorldDir,
          ),
        );
      }
    }
  }

  if (props.spec.sweep && props.spec.sweep.path.length >= 2 && props.spec.sweep.section.length >= 3) {
    faces = sweepFaces;
    const sw = props.spec.sweep;
    const swMat = sw.finish?.material ?? null;
    const sectionCCW: readonly IAutoMovieVector2[] =
      measurePlanarArea(sw.section) >= 0 ? sw.section : [...sw.section].reverse();
    const rings: IAutoMovieVector3[][] = sweepRings(sw.path, sectionCCW);
    const nSec: number = sectionCCW.length;

    for (let s = 0; s + 1 < rings.length; ++s) {
      const r0 = rings[s]!;
      const r1 = rings[s + 1]!;
      const center0: IAutoMovieVector3 = sw.path[s]!;
      const center1: IAutoMovieVector3 = sw.path[s + 1]!;
      const midCenter: IAutoMovieVector3 = {
        x: (center0.x + center1.x) * 0.5,
        y: (center0.y + center1.y) * 0.5,
        z: (center0.z + center1.z) * 0.5,
      };
      for (let j = 0; j < nSec; ++j) {
        const jNext: number = (j + 1) % nSec;
        const quad: IAutoMovieVector3[] = [r0[j]!, r1[j]!, r1[jNext]!, r0[jNext]!];
        const e1: IAutoMovieVector3 = subtract(quad[1]!, quad[0]!);
        const e2: IAutoMovieVector3 = subtract(quad[3]!, quad[0]!);
        let n: IAutoMovieVector3 = normalize(cross(e1, e2));
        const quadMid: IAutoMovieVector3 = {
          x: (quad[0]!.x + quad[1]!.x + quad[2]!.x + quad[3]!.x) * 0.25,
          y: (quad[0]!.y + quad[1]!.y + quad[2]!.y + quad[3]!.y) * 0.25,
          z: (quad[0]!.z + quad[1]!.z + quad[2]!.z + quad[3]!.z) * 0.25,
        };
        if (dot(n, subtract(midCenter, quadMid)) < 0) {
          n = { x: -n.x, y: -n.y, z: -n.z };
        }
        faces.push(
          makeWorldFace(
            `${props.path.join("/")}/sweep/${s}/${j}`,
            "wall",
            n,
            quad,
            [],
            swMat,
            toWorld,
            toWorldDir,
          ),
        );
      }
    }

    const startDir: IAutoMovieVector3 = normalize(subtract(sw.path[1]!, sw.path[0]!));
    const endDir: IAutoMovieVector3 = normalize(
      subtract(sw.path[sw.path.length - 2]!, sw.path[sw.path.length - 1]!),
    );
    if (sw.closed !== false) {
      faces.push(
        makeWorldFace(
          `${props.path.join("/")}/sweep/start`,
          "wall",
          startDir,
          rings[0]!,
          [],
          swMat,
          toWorld,
          toWorldDir,
        ),
      );
      faces.push(
        makeWorldFace(
          `${props.path.join("/")}/sweep/end`,
          "wall",
          endDir,
          rings[rings.length - 1]!,
          [],
          swMat,
          toWorld,
          toWorldDir,
        ),
      );
    } else {
      const secSpan: number =
        Math.max(...sectionCCW.map((p) => p.x)) - Math.min(...sectionCCW.map((p) => p.x));
      openSides.push(
        { id: "sweep-start", width: secSpan, outline: rings[0]!.map(toWorld) },
        { id: "sweep-end", width: secSpan, outline: rings[rings.length - 1]!.map(toWorld) },
      );
    }
  }

  const joinedFaces: IRoomFace[] =
    extrudeFaces.length > 0 && sweepFaces.length > 0
      ? joinRegionFaces(extrudeFaces, sweepFaces)
      : extrudeFaces.length > 0
        ? extrudeFaces
        : sweepFaces;

  const bounds: IAutoMovieWorldBounds = computeBounds(joinedFaces, openSides, frame.position);
  const measured = measureRegionVolume(joinedFaces);
  const enclosed: boolean = openSides.length === 0 && measured.volumeCubicMeters > EPS;

  return {
    record: {
      spaceId: props.spaceId,
      path: props.path,
      inside: props.spec.inside ?? null,
      declarationIndex: props.declarationIndex,
      bounds,
      frame,
      faces: joinedFaces,
      openSides,
      enclosed,
      volumeCubicMeters: enclosed ? measured.volumeCubicMeters : 0,
      surfaceSquareMeters: measured.surfaceSquareMeters,
      ...(planOuter ? { planOuter } : {}),
      ...(planHoles?.length ? { planHoles } : {}),
      ...(yRange ? { yRange } : {}),
      ...(props.spec.air !== undefined ? { air: props.spec.air } : {}),
    },
    movingGaps,
  };
}

function extractPlanRings(outline: IAutoMovieEnvironmentOutline): {
  readonly outer: readonly IAutoMovieVector2[];
  readonly holes: readonly (readonly IAutoMovieVector2[])[];
} {
  if (outline.type === "rectangle") {
    const outer: IAutoMovieVector2[] = [
      { x: outline.x, y: outline.z },
      { x: outline.x + outline.width, y: outline.z },
      { x: outline.x + outline.width, y: outline.z + outline.depth },
      { x: outline.x, y: outline.z + outline.depth },
    ];
    return { outer, holes: [] };
  }
  const rawOuter: IAutoMovieVector2[] = outline.vertices.map((p) => ({
    x: p.x,
    y: p.z,
  }));
  const outer: IAutoMovieVector2[] =
    measurePlanarArea(rawOuter) >= 0 ? rawOuter : [...rawOuter].reverse();
  const holes: IAutoMovieVector2[][] = (outline.holes ?? []).map((ring) => {
    const pts: IAutoMovieVector2[] = ring.map((p) => ({ x: p.x, y: p.z }));
    return measurePlanarArea(pts) <= 0 ? pts : [...pts].reverse();
  });
  return { outer, holes };
}

function makeWorldFace(
  id: string,
  kind: IRoomFace["kind"],
  localNormal: IAutoMovieVector3,
  localOuter: readonly IAutoMovieVector3[],
  localHoles: readonly (readonly IAutoMovieVector3[])[],
  material: IRoomFace["material"],
  toWorld: (p: IAutoMovieVector3) => IAutoMovieVector3,
  toWorldDir: (v: IAutoMovieVector3) => IAutoMovieVector3,
): IRoomFace {
  const normal: IAutoMovieVector3 = toWorldDir(localNormal);
  let outline: IAutoMovieVector3[] = localOuter.map(toWorld);
  if (measureFaceArea3d(outline, normal) < 0) outline = outline.reverse();
  const holes: IAutoMovieVector3[][] = localHoles.map((hole) => {
    const mapped: IAutoMovieVector3[] = hole.map(toWorld);
    return measureFaceArea3d(mapped, normal) > 0 ? mapped.reverse() : mapped;
  });
  return {
    id,
    kind,
    normal,
    behind: null,
    material,
    outline,
    holes,
    openings: [],
  };
}

function sweepRings(
  path: readonly IAutoMovieVector3[],
  section: readonly IAutoMovieVector2[],
): IAutoMovieVector3[][] {
  const rings: IAutoMovieVector3[][] = [];
  let prevTangent: IAutoMovieVector3 = normalize(subtract(path[1]!, path[0]!));
  const seedUp: IAutoMovieVector3 =
    Math.abs(prevTangent.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  let right: IAutoMovieVector3 = normalize(cross(prevTangent, seedUp));
  let up: IAutoMovieVector3 = normalize(cross(right, prevTangent));

  for (let i = 0; i < path.length; ++i) {
    const origin: IAutoMovieVector3 = path[i]!;
    const tangent: IAutoMovieVector3 =
      i === 0
        ? prevTangent
        : i === path.length - 1
          ? normalize(subtract(path[i]!, path[i - 1]!))
          : normalize(subtract(path[i + 1]!, path[i - 1]!));
    if (i > 0) {
      // Minimum-twist parallel transport of (right, up) from prevTangent to tangent.
      const proj: number = dot(right, tangent);
      const nextRight: IAutoMovieVector3 = {
        x: right.x - proj * tangent.x,
        y: right.y - proj * tangent.y,
        z: right.z - proj * tangent.z,
      };
      const len: number = hypotBinary64(
        hypotBinary64(nextRight.x, nextRight.y),
        nextRight.z,
      );
      if (len > EPS) {
        right = { x: nextRight.x / len, y: nextRight.y / len, z: nextRight.z / len };
        up = normalize(cross(right, tangent));
      }
      prevTangent = tangent;
    }
    rings.push(
      section.map((pt) => ({
        x: origin.x + right.x * pt.x + up.x * pt.y,
        y: origin.y + right.y * pt.x + up.y * pt.y,
        z: origin.z + right.z * pt.x + up.z * pt.y,
      })),
    );
  }
  return rings;
}

function computeBounds(
  faces: readonly IRoomFace[],
  openSides: readonly IRoomOpenSide[],
  fallback: IAutoMovieVector3,
): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;

  const visit = (p: IAutoMovieVector3): void => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  };

  for (const face of faces) {
    for (const p of face.outline) visit(p);
  }
  for (const side of openSides) {
    for (const p of side.outline ?? []) visit(p);
  }
  if (minX === Infinity) {
    return { min: { ...fallback }, max: { ...fallback } };
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}
