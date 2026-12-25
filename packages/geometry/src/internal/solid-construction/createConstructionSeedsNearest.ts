import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import { CONSTRUCTION_SEEDS_GRID } from "./CONSTRUCTION_SEEDS_GRID";
import type { IConstructionSeedGrid } from "./IConstructionSeedGrid";
import { hypotBinary64 } from "../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Find the coarse grid chart point nearest a world point. */
export function createConstructionSeedsNearest(
  surface: IAutoMovieSolidSurface,
  p: Readonly<AutoMovieVector3Tuple>,
  cache?: Map<IAutoMovieSolidSurface, IConstructionSeedGrid>,
): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
  let grid: IConstructionSeedGrid | undefined = cache?.get(surface);
  if (grid === undefined) {
    const [u0, u1]: [number, number] = surface.domain ?? [0, 1];
    const period: number = surface.period ?? 1;
    const rows: number = CONSTRUCTION_SEEDS_GRID[0];
    const cols: number = CONSTRUCTION_SEEDS_GRID[1];
    const capacity: number = (rows + 1) * cols;
    const us: Float64Array = new Float64Array(capacity);
    const vs: Float64Array = new Float64Array(capacity);
    const px: Float64Array = new Float64Array(capacity);
    const py: Float64Array = new Float64Array(capacity);
    const pz: Float64Array = new Float64Array(capacity);
    let count: number = 0;
    let failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null =
      null;
    const pointReader: IAutoMovieSolidSurface["point"] | undefined =
      surface.point;
    for (let i: number = 0; i <= rows; i++) {
      const u: number = u0 + ((u1 - u0) * i) / rows;
      for (let j: number = 0; j < cols; j++) {
        const v: number = (period * j) / cols;
        let pt: AutoMovieVector3Tuple;
        if (pointReader !== undefined) {
          const read: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
            pointReader(u, v);
          if (!read.success) {
            failure ??= read;
            continue;
          }
          pt = read.value;
        } else {
          const read: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
            surface,
            u,
            v,
          );
          if (!read.success) {
            failure ??= read;
            continue;
          }
          if (read.value === null) continue;
          pt = read.value.p;
        }
        us[count] = u;
        vs[count] = v;
        px[count] = pt[0];
        py[count] = pt[1];
        pz[count] = pt[2];
        count += 1;
      }
    }
    grid = { count, u: us, v: vs, px, py, pz, failure };
    cache?.set(surface, grid);
  }
  const count: number = grid.count;
  if (count === 0)
    return (
      grid.failure ??
      refuseGeometry(
        "construction",
        "The host chart has no samples for a coarse seed.",
      )
    );
  const qx: number = p[0];
  const qy: number = p[1];
  const qz: number = p[2];
  const px: Float64Array = grid.px;
  const py: Float64Array = grid.py;
  const pz: Float64Array = grid.pz;
  let bestIndex: number = -1;
  let bestDistSq: number = Infinity;
  let overflowed: boolean = false;
  for (let k: number = 0; k < count; k++) {
    const dx: number = px[k]! - qx;
    const dy: number = py[k]! - qy;
    const dz: number = pz[k]! - qz;
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 === Infinity || (d2 === 0 && (dx !== 0 || dy !== 0 || dz !== 0))) {
      overflowed = true;
      break;
    }
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIndex = k;
    }
  }
  if (overflowed) {
    bestIndex = -1;
    let distance: number = Infinity;
    for (let k: number = 0; k < count; k++) {
      const d: number = hypotBinary64(px[k]! - qx, py[k]! - qy, pz[k]! - qz);
      if (d < distance) {
        distance = d;
        bestIndex = k;
      }
    }
  }
  return bestIndex < 0
    ? (grid.failure ??
        refuseGeometry(
          "construction",
          "The host chart has no samples for a coarse seed.",
        ))
    : { success: true, value: [grid.u[bestIndex]!, grid.v[bestIndex]!] };
}
