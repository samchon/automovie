import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { compareSweepCorners } from "./compareSweepCorners";
import { environmentFrame } from "./environmentFrame";
import { faceRectangle } from "./faceRectangle";
import { joinRegionFaces } from "./joinRegionFaces";
import { measureFaceArea3d } from "./measureFaceArea3d";
import { measureRegionVolume } from "./measureRegionVolume";
import { sweepRings } from "./sweepRings";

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
  readonly resolvePart?: (path: readonly [string, ...string[]]) => IAutoMovieRigidTransform | undefined;
  readonly spec: Omit<IAutoMovieEnvironmentEnclosed, "type">;
}): {
  readonly record: IEnvironmentRegionRecord;
  readonly faults: readonly EnvironmentFault[];
  readonly movingGaps: Readonly<Record<string, number>>;
} {
  const frame: IAutoMovieRigidTransform =
    props.spec.frame ?? props.frame ?? environmentFrame();
  const faults: EnvironmentFault[] = [];
  const toWorld = preparePoint(frame);
  const toWorldDir = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(frame.rotation, v);

  const extrudeFaces: IRoomFace[] = [];
  const sweepFaces: IRoomFace[] = [];
  let faces: IRoomFace[] = extrudeFaces;
  const openSides: IRoomOpenSide[] = [];
  const movingGaps: Record<string, number> = Object.create(null);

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
      if (gap > EPS && side.edgeIndex === undefined && !side.outline) {
        openSides.push({ id: side.id, width: gap });
      }
    } else if (
      side.openWidth !== undefined &&
      side.openWidth > EPS &&
      side.edgeIndex === undefined && !side.outline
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
    const { outer, holes, reversed } = extractPlanRings(ext.outline);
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

    // A side can name its plane by its posed outline instead of an edge number.
    for (const side of props.spec.sides ?? []) {
      const at = ["entries", ...props.path, "content", "sides", side.id];
      if (side.edgeIndex !== undefined) {
        if (!outer[side.edgeIndex]) faults.push(new EnvironmentFault([...at, "edgeIndex"], "Unknown enclosure edge"));
        continue;
      }
      if (!side.outline?.length && !side.part) continue;
      const part = side.part ? props.resolvePart?.(side.part) : frame;
      if (!part || !side.outline?.length) {
        faults.push(new EnvironmentFault([...at, !part ? "part" : "outline"],
          !part ? "Missing closing part " + JSON.stringify(side.part) : "A closing part needs its panel outline"));
        continue;
      }
      const points = side.outline.map(preparePoint(prepareRelative(frame)(part)));
      const edges = outer.flatMap((a, i) => {
        const b = outer[(i + 1) % outer.length]!;
        const dx = b.x - a.x, dz = b.y - a.y;
        const squared = dx * dx + dz * dz;
        if (!squared || !points.every((p) =>
          Math.abs((p.x - a.x) * dz - (p.z - a.y) * dx) <= weldDistance(squared))) return [];
        return [reversed ? (2 * outer.length - 2 - i) % outer.length : i];
      });
      if (edges.length !== 1 || sideByEdge.has(edges[0]!)) {
        faults.push(new EnvironmentFault([...at, "outline"], "Name the unique enclosure edge closed by this panel"));
      } else sideByEdge.set(edges[0]!, side);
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
      // Edge indices refer to the author's winding even after ring normalization.
      const edge: number = reversed ? (2 * outer.length - 2 - i) % outer.length : i;
      const side = sideByEdge.get(edge);
      const faceMat = side?.finish?.material ?? wallMat;
      const wallId = `${props.path.join("/")}/walls/${edge}`;
      const ux = dx / edgeLen;
      const uz = dz / edgeLen;
      const strip = (left: number, right: number): IAutoMovieVector3[] => [
        { x: a.x + ux * left, y: baseY, z: a.y + uz * left },
        { x: a.x + ux * right, y: baseY, z: a.y + uz * right },
        { x: a.x + ux * right, y: topY, z: a.y + uz * right },
        { x: a.x + ux * left, y: topY, z: a.y + uz * left },
      ];
      const close = (left: number, right: number, suffix: string): void => {
        if (right <= left) return;
        faces.push(makeWorldFace(wallId + suffix, "wall", normalLocal, strip(left, right), [],
          faceMat, toWorld, toWorldDir));
      };
      if (!side) {
        close(0, edgeLen, "");
        continue;
      }
      const at = ["entries", ...props.path, "content", "sides", side.id];
      const open = (left: number, right: number, id: string): void => {
        if (right <= left) return;
        openSides.push({ id, width: right - left, outline: strip(left, right).map(toWorld) });
      };
      const request = side.travel ? movingGaps[side.id]! : side.openWidth ?? 0;
      const width = Math.min(edgeLen, Math.max(0, request));
      if (request !== width) faults.push(new EnvironmentFault(
        [...at, side.travel ? "travel" : "openWidth"],
        `Opening width ${request} m falls outside edge range 0 to ${edgeLen} m`,
        undefined, undefined, Math.abs(request - width),
      ));
      if (side.travel) movingGaps[side.id] = width;
      if (side.part || side.outline) {
        const part = side.part ? props.resolvePart?.(side.part) : frame;
        if (!part) {
          faults.push(new EnvironmentFault([...at, "part"], "Missing closing part " + JSON.stringify(side.part)));
        } else if (side.outline?.length) {
          const relative = prepareRelative(frame)(part);
          const map = preparePoint(relative);
          const points = side.outline.map(map);
          const snap = (v: number, lo: number, hi: number): number =>
            Math.abs(v - lo) <= weldDistance(hi - lo) ? lo : Math.abs(v - hi) <= weldDistance(hi - lo) ? hi : v;
          const polygon = points.map((p) => ({
            x: snap((p.x - a.x) * ux + (p.z - a.y) * uz, 0, edgeLen),
            y: snap(p.y, baseY, topY),
          }));
          const panel = faceRectangle(polygon);
          const aligned = !side.normal || Math.abs(dot(normalize(rotateVector(relative.rotation, side.normal)), normalLocal)) >= 1 - EPS;
          const plane = points.every((p) =>
            Math.abs((p.x - a.x) * normalLocal.x + (p.z - a.y) * normalLocal.z) <= EPS * edgeLen);
          if (aligned && plane && panel.exact && panel.bottom <= baseY && panel.top >= topY) {
            const left = Math.min(edgeLen, Math.max(0, panel.left));
            const right = Math.min(edgeLen, Math.max(0, panel.right));
            close(left, right, "");
            open(0, left, side.id);
            open(right, edgeLen, left > 0 ? side.id + "/right" : side.id);
            movingGaps[side.id] = Math.max(left, edgeLen - right);
            continue;
          }
          if (aligned && plane) {
            const project = (p: IAutoMovieVector2): IAutoMovieVector3 =>
              ({ x: a.x + ux * p.x, y: p.y, z: a.y + uz * p.x });
            const wall = [{ outer: [
              { x: 0, y: baseY }, { x: edgeLen, y: baseY },
              { x: edgeLen, y: topY }, { x: 0, y: topY },
            ] }];
            const covered = combinePlanarRegions(wall, [{ outer: polygon }], "intersection");
            const gaps = combinePlanarRegions(wall, [{ outer: polygon }], "difference");
            if (covered.success && gaps.success && !gaps.value.some((gap) => gap.holes?.length)) {
              for (const [j, piece] of covered.value.entries()) {
                faces.push(makeWorldFace(wallId + (j ? "/" + j : ""), "wall", normalLocal,
                  piece.outer.map(project), (piece.holes ?? []).map((h) => h.map(project)), faceMat, toWorld, toWorldDir));
              }
              let widest = 0;
              for (const [j, gap] of gaps.value.entries()) {
                const bounds = faceRectangle(gap.outer);
                const width = bounds.right - bounds.left;
                widest = Math.max(widest, width);
                openSides.push({ id: j ? side.id + "/" + j : side.id, width, outline: gap.outer.map(project).map(toWorld) });
              }
              movingGaps[side.id] = widest;
              continue;
            }
          }
          faults.push(new EnvironmentFault([...at, "outline"],
            "Cannot resolve an opening on this edge from the posed panel outline"));
        } else if (!side.travel && side.openWidth === undefined) {
          faults.push(new EnvironmentFault([...at, "outline"], "A closing part needs its panel outline"));
        }
      }
      if (width === 0) close(0, edgeLen, "");
      else {
        const left = (edgeLen - width) / 2;
        open(left, left + width, side.id);
        close(0, left, "/left");
        close(left + width, edgeLen, "/right");
      }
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

  const sweep = props.spec.sweep;
  if (sweep && (sweep.path.length < 2 || sweep.section.length < 3 ||
      measurePlanarArea(sweep.section) === 0 ||
      sweep.path.some((p, i) => i > 0 && p.x === sweep.path[i - 1]!.x &&
        p.y === sweep.path[i - 1]!.y && p.z === sweep.path[i - 1]!.z))) {
    faults.push(new EnvironmentFault(["entries", ...props.path, "content", "sweep"],
      "A sweep needs distinct consecutive stations and a section with positive area"));
  } else if (sweep) {
    faces = sweepFaces;
    const sw = sweep;
    const swMat = sw.finish?.material ?? null;
    const sectionCCW: readonly IAutoMovieVector2[] =
      measurePlanarArea(sw.section) >= 0 ? sw.section : [...sw.section].reverse();
    const rings: IAutoMovieVector3[][] = sweepRings(sw.path, sectionCCW);
    const nSec: number = sectionCCW.length;

    for (let s = 0; s + 1 < rings.length; ++s) {
      const r0 = rings[s]!;
      const r1 = rings[s + 1]!;
      for (let j = 0; j < nSec; ++j) {
        const jNext: number = (j + 1) % nSec;
        const quad: IAutoMovieVector3[] = [r0[j]!, r1[j]!, r1[jNext]!, r0[jNext]!];
        const e1: IAutoMovieVector3 = subtract(quad[1]!, quad[0]!);
        const e2: IAutoMovieVector3 = subtract(quad[3]!, quad[0]!);
        // A CCW section has its interior to the left of each edge. Right cross up
        // points against travel even when the section excludes the path origin.
        const n: IAutoMovieVector3 = normalize(cross(e2, e1));
        const id = `${props.path.join("/")}/sweep/${s}/${j}`;
        const diagonal = subtract(quad[2]!, quad[0]!);
        if (Math.abs(dot(n, diagonal)) <= weldDistance(hypotBinary64(diagonal.x, diagonal.y, diagonal.z))) {
          faces.push(makeWorldFace(id, "wall", n, quad, [], swMat, toWorld, toWorldDir));
          continue;
        }
        // The cutter uses the same section ordering for its tetrahedron edges.
        const start = compareSweepCorners(sectionCCW[j]!, sectionCCW[jNext]!) < 0 ? 0 : 1;
        for (const k of [start, start + 2]) {
          const a = quad[k]!, b = quad[(k + 1) % 4]!, c = quad[(k + 2) % 4]!;
          const normal = normalize(cross(subtract(c, a), subtract(b, a)));
          faces.push(makeWorldFace(k === start ? id : id + "/2", "wall", normal, [a, b, c], [],
            swMat, toWorld, toWorldDir));
        }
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
  const measured = measureRegionVolume(joinedFaces, { skipVolume: openSides.length > 0 });
  const enclosed: boolean = openSides.length === 0 && measured.volumeCubicMeters > 0;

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
      ...(yRange && !sweepFaces.length ? { yRange } : {}),
      ...(props.spec.air !== undefined ? { air: props.spec.air } : {}),
    },
    faults,
    movingGaps,
  };
}

function extractPlanRings(outline: IAutoMovieEnvironmentOutline): {
  readonly reversed: boolean;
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
    return { outer, holes: [], reversed: false };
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
  return { outer, holes, reversed: outer !== rawOuter };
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
