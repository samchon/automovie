import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { identity } from "../rotation/quaternion";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import type { IWrapSurroundings } from "./IWrapSurroundings";

const HERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: identity(),
};

const EMPTY_FLOATS: Float64Array = new Float64Array(0);
const EMPTY_INTS: Int32Array = new Int32Array(0);
const ZERO_START: Int32Array = new Int32Array([0]);
const ONE_SKIP: Int32Array = new Int32Array([1]);
const SEGMENT_SIDES: Int32Array = new Int32Array([-1, -1]);

/** Range in which a squared Euclidean distance neither overflows nor underflows binary64. */
const SAFE_LIMIT: number = 1e150;

/** Mutable single-segment or single-point core reused across bar queries. */
interface IMutableBarCore {
  count: number;
  readonly vertices: Float64Array;
  readonly faces: Float64Array;
  readonly starts: Int32Array;
  readonly loops: Int32Array;
  readonly edges: Float64Array;
  readonly sides: Int32Array;
  readonly radius: number;
  readonly disc: null;
  readonly centre: Float64Array;
  reach: number;
  readonly axis: Float64Array;
  readonly girth: number;
  tolerance: number;
}

/** Mutable single-part surface-gap body reused across bar queries. */
interface IMutableBarBody {
  readonly nodes: Float64Array;
  readonly skips: Int32Array;
  readonly cores: readonly [IMutableBarCore];
  readonly corners: Float64Array;
  readonly holds: "nothing";
  readonly seeds: Float64Array;
  readonly floor: null;
  readonly centre: Float64Array;
  reach: number;
  readonly spread: number;
}

function allocateBarBody(count: 1 | 2): IMutableBarBody {
  const core: IMutableBarCore = {
    count,
    vertices: new Float64Array(3 * count),
    faces: EMPTY_FLOATS,
    starts: ZERO_START,
    loops: EMPTY_INTS,
    edges: count === 2 ? new Float64Array(15) : EMPTY_FLOATS,
    sides: count === 2 ? SEGMENT_SIDES : EMPTY_INTS,
    radius: 0,
    disc: null,
    centre: new Float64Array(3),
    reach: 0,
    axis: new Float64Array(6),
    girth: 0,
    tolerance: 0,
  };
  return {
    nodes: new Float64Array([0, 0, 0, 0, 0, 0, 0, 1]),
    skips: ONE_SKIP,
    cores: [core],
    corners: EMPTY_FLOATS,
    holds: "nothing",
    seeds: new Float64Array(3),
    floor: null,
    centre: new Float64Array(3),
    reach: 0,
    spread: 0,
  };
}

function writePointBody(
  body: IMutableBarBody,
  ax: number,
  ay: number,
  az: number,
): ISurfaceGapBody {
  const core: IMutableBarCore = body.cores[0];
  core.vertices[0] = ax;
  core.vertices[1] = ay;
  core.vertices[2] = az;
  core.centre[0] = ax;
  core.centre[1] = ay;
  core.centre[2] = az;
  core.reach = 0;
  core.axis[0] = ax;
  core.axis[1] = ay;
  core.axis[2] = az;
  core.axis[3] = ax;
  core.axis[4] = ay;
  core.axis[5] = az;
  core.tolerance = 0;
  body.nodes[0] = ax;
  body.nodes[1] = ay;
  body.nodes[2] = az;
  body.nodes[3] = ax;
  body.nodes[4] = ay;
  body.nodes[5] = az;
  body.seeds[0] = ax;
  body.seeds[1] = ay;
  body.seeds[2] = az;
  body.centre[0] = ax;
  body.centre[1] = ay;
  body.centre[2] = az;
  body.reach = 0;
  return body as unknown as ISurfaceGapBody;
}

function writeSegmentBody(
  body: IMutableBarBody,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wx: number,
  wy: number,
  wz: number,
  long: number,
): ISurfaceGapBody {
  const core: IMutableBarCore = body.cores[0];
  const half: number = long / 2;
  const mx: number = (ax + bx) / 2;
  const my: number = (ay + by) / 2;
  const mz: number = (az + bz) / 2;
  core.vertices[0] = ax;
  core.vertices[1] = ay;
  core.vertices[2] = az;
  core.vertices[3] = bx;
  core.vertices[4] = by;
  core.vertices[5] = bz;
  core.edges[0] = ax;
  core.edges[1] = ay;
  core.edges[2] = az;
  core.edges[3] = wx / long;
  core.edges[4] = wy / long;
  core.edges[5] = wz / long;
  core.centre[0] = mx;
  core.centre[1] = my;
  core.centre[2] = mz;
  core.reach = half;
  core.axis[0] = ax;
  core.axis[1] = ay;
  core.axis[2] = az;
  core.axis[3] = bx;
  core.axis[4] = by;
  core.axis[5] = bz;
  core.tolerance = SEPARATION_SHARE * half;
  body.nodes[0] = ax < bx ? ax : bx;
  body.nodes[1] = ay < by ? ay : by;
  body.nodes[2] = az < bz ? az : bz;
  body.nodes[3] = ax > bx ? ax : bx;
  body.nodes[4] = ay > by ? ay : by;
  body.nodes[5] = az > bz ? az : bz;
  body.seeds[0] = ax;
  body.seeds[1] = ay;
  body.seeds[2] = az;
  body.centre[0] = mx;
  body.centre[1] = my;
  body.centre[2] = mz;
  body.reach = half;
  return body as unknown as ISurfaceGapBody;
}

/** Prepare the distances between bars and the surfaces of the parts under them. */
export function prepareWrapSurroundings(
  bodies: readonly ISurfaceGapBody[],
): IWrapSurroundings {
  const segmentBody: IMutableBarBody = allocateBarBody(2);
  const pointBody: IMutableBarBody = allocateBarBody(1);
  writeSegmentBody(segmentBody, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1);
  const work: ISurfaceGapWorkspace = createSurfaceGapWorkspace([
    ...bodies,
    segmentBody as unknown as ISurfaceGapBody,
  ]);
  const gap: ISurfaceGap = createSurfaceGap();
  const count: number = bodies.length;
  const bodyCentres: Float64Array = new Float64Array(3 * count);
  const bodyReaches: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const body: ISurfaceGapBody = bodies[i]!;
    bodyCentres[3 * i] = body.centre[0]!;
    bodyCentres[3 * i + 1] = body.centre[1]!;
    bodyCentres[3 * i + 2] = body.centre[2]!;
    bodyReaches[i] = body.reach;
  }
  let active: boolean = false;

  return {
    ball: ball(),
    meet: (a, b, within, hear) => {
      const nested: boolean = active;
      active = true;
      const useSeg: IMutableBarBody = nested ? allocateBarBody(2) : segmentBody;
      const usePt: IMutableBarBody = nested ? allocateBarBody(1) : pointBody;
      const useWork: ISurfaceGapWorkspace = nested
        ? createSurfaceGapWorkspace([...bodies, useSeg as unknown as ISurfaceGapBody])
        : work;
      const useGap: ISurfaceGap = nested ? createSurfaceGap() : gap;
      try {
        let from: IAutoMovieVector3 = a();
        let to: IAutoMovieVector3 = b();
        let fx: number = from.x;
        let fy: number = from.y;
        let fz: number = from.z;
        let tx: number = to === from ? fx : to.x;
        let ty: number = to === from ? fy : to.y;
        let tz: number = to === from ? fz : to.z;
        let wx: number = tx - fx;
        let wy: number = ty - fy;
        let wz: number = tz - fz;
        let square: number = wx * wx + wy * wy + wz * wz;
        let barBody: ISurfaceGapBody | null = null;

        for (let i: number = 0; i < count; ++i) {
          const cx: number = bodyCentres[3 * i]!;
          const cy: number = bodyCentres[3 * i + 1]!;
          const cz: number = bodyCentres[3 * i + 2]!;
          const limit: number = bodyReaches[i]! + within;
          let share: number = 0;
          if (square !== 0) {
            const raw: number =
              ((cx - fx) * wx + (cy - fy) * wy + (cz - fz) * wz) / square;
            share = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
          }
          const dx: number = fx + wx * share - cx;
          const dy: number = fy + wy * share - cy;
          const dz: number = fz + wz * share - cz;
          const distSq: number = dx * dx + dy * dy + dz * dz;
          if (limit < SAFE_LIMIT && distSq < Infinity) {
            if (distSq >= limit * limit) continue;
          } else if (hypotBinary64(dx, dy, dz) >= limit) {
            continue;
          }
          if (barBody === null) {
            const long: number =
              square > 1e-260 && square < 1e300
                ? Math.sqrt(square)
                : hypotBinary64(wx, wy, wz);
            const reachMax: number = Math.max(
              Math.abs(fx),
              Math.abs(fy),
              Math.abs(fz),
              Math.abs(tx),
              Math.abs(ty),
              Math.abs(tz),
            );
            barBody =
              long <= weldDistance(reachMax)
                ? writePointBody(usePt, fx, fy, fz)
                : writeSegmentBody(useSeg, fx, fy, fz, tx, ty, tz, wx, wy, wz, long);
          }
          if (!readSurfaceGap(bodies[i]!, HERE, barBody, HERE, within, useWork, useGap))
            continue;
          hear(useGap.distance, { ...useGap.normal }, { ...useGap.pointB });
          // Only the one who hears of a part moves the ends of the bar.
          const start: IAutoMovieVector3 = a();
          const end: IAutoMovieVector3 = b();
          if (start !== from || end !== to) {
            from = start;
            to = end;
            fx = from.x;
            fy = from.y;
            fz = from.z;
            tx = to === from ? fx : to.x;
            ty = to === from ? fy : to.y;
            tz = to === from ? fz : to.z;
            wx = tx - fx;
            wy = ty - fy;
            wz = tz - fz;
            square = wx * wx + wy * wy + wz * wz;
            barBody = null;
          }
        }
      } finally {
        if (!nested) active = false;
      }
    },
  };

  /** Around the middle of the box of all balls. */
  function ball(): IWrapSurroundings["ball"] {
    if (count === 0) return null;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      const cx: number = bodyCentres[3 * i]!;
      const cy: number = bodyCentres[3 * i + 1]!;
      const cz: number = bodyCentres[3 * i + 2]!;
      const r: number = bodyReaches[i]!;
      if (cx - r < minX) minX = cx - r;
      if (cx + r > maxX) maxX = cx + r;
      if (cy - r < minY) minY = cy - r;
      if (cy + r > maxY) maxY = cy + r;
      if (cz - r < minZ) minZ = cz - r;
      if (cz + r > maxZ) maxZ = cz + r;
    }
    const cx0: number = (minX + maxX) / 2;
    const cy0: number = (minY + maxY) / 2;
    const cz0: number = (minZ + maxZ) / 2;
    let radius: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const extent: number =
        hypotBinary64(
          cx0 - bodyCentres[3 * i]!,
          cy0 - bodyCentres[3 * i + 1]!,
          cz0 - bodyCentres[3 * i + 2]!,
        ) + bodyReaches[i]!;
      if (extent > radius) radius = extent;
    }
    return {
      centre: { x: cx0, y: cy0, z: cz0 },
      radius,
    };
  }
}
