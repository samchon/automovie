import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceLayer } from "../../space/AutoMovieGeometrySurfaceLayer";
import { atanBinary64, cosBinary64, tanBinary64 } from "../binary64/binary64Operations";
import { missGeometry } from "../geometry-result/missGeometry";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { searchSorted } from "../sorted-search/searchSorted";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import { VISUAL_APPROXIMATION_POLICY } from "../visual-tolerance/VISUAL_APPROXIMATION_POLICY";
import { EDGES_ACROSS } from "./EDGES_ACROSS";
import type { ICorners } from "./ICorners";
import type { INearSolid } from "./INearSolid";
import type { ISpan } from "./ISpan";
import { clearAlong } from "./clearAlong";
import { divideNear } from "./divideNear";
import { holdsPoint } from "./holdsPoint";
import { joinSpans } from "./joinSpans";
import { listNearSolids } from "./listNearSolids";
import { measureCorners } from "./measureCorners";
import { prepareSteepness } from "./prepareSteepness";
import { prepareSurfaceClock } from "./prepareSurfaceClock";
import { prepareCorners } from "./prepareCorners";
import { readCorner } from "./readCorner";
import { spanPoints } from "./spanPoints";
import { spreadMatter } from "./spreadMatter";
import { weldSurface } from "./weldSurface";

/** Work out the depth of the matter over each corner row by row. */
export function prepareSurfaceLayer({
  positions,
  indices,
  up,
  repose,
  seconds,
  patches,
  lays,
  presses,
  leaves = [],
}: AutoMovieGeometrySurfaceLayer.IProps): IAutoMovieResult<
  AutoMovieGeometrySurfaceLayer.IPrepared,
  IAutoMovieGeometryError,
  AutoMovieGeometrySurfaceLayer.IPrepared
> {
  // With nothing to lay or press there are no affected faces. Keep the
  // ordinary path for presses, whose invalid solids still require findings.
  if (patches.length === 0 && lays.length === 0 && presses.length === 0)
    return {
      success: true,
      value: {
        positions: new Float64Array(0),
        normals: new Float64Array(0),
        indices: new Uint32Array(0),
        read: () => new Float32Array(0),
        laid: 0,
        taken: 0,
      },
    };
  const errors: IAutoMovieGeometryError[] = [];
  const welded: ReturnType<typeof weldSurface> = weldSurface(
    positions,
    indices,
  );
  const slope: number = repose < STICKS
    ? tanBinary64(repose * DEG2RAD)
    : Infinity;
  const least: number = cosBinary64(repose * DEG2RAD);
  let nearest: ReturnType<typeof prepareNearestSurfacePoint> | undefined;
  /** The point of the surface that receives what comes from a place, which can be above it. */
  function receiving(place: IAutoMovieVector3): IAutoMovieVector3 {
    nearest ??= prepareNearestSurfacePoint(welded.positions, welded.indices);
    const hit = nearest([place.x, place.y, place.z]);
    return hit
      ? { x: hit.point[0]!, y: hit.point[1]!, z: hit.point[2]! }
      : place;
  }
  const covered: readonly ({ readonly place: IAutoMovieVector3; readonly radius: number } | null)[] =
    patches.map(({ within }) => within && { place: receiving(within.place), radius: within.radius });
  const landings: readonly (readonly (IAutoMovieVector3 | null)[])[] = lays.map(({ places, volumes }) =>
    places.map((place, row) => (place && volumes[row]! > 0 ? receiving(place) : null)));
  // The rims of the patches and the widths of the tracks share one repose.
  const { rims, radii: spreads }: ReturnType<typeof spreadMatter> = spreadMatter({
    slope,
    patches: covered.map((round, i) => (patches[i]!.depth > 0 ? round : null)),
    lays: lays.map(({ volumes, radius }, i) => ({ places: landings[i]!, volumes, radius })),
  });

  // Matter stands above the surface, so what passes over it is looked for that much farther out.
  const whole: ISpan = spanPoints(welded.positions);
  const reach: number = patches.reduce((sum, { depth }) => sum + depth, 0) +
    lays.reduce((sum, { volumes }, i) => sum + peakOf(sumOf(volumes), spreads[i]!), 0);
  const near: readonly INearSolid[] = listNearSolids(
    presses,
    {
      least: whole.least.map((value) => value - reach),
      most: whole.most.map((value) => value + reach),
    },
    reach,
    (error) => void errors.push(error),
  );
  // Refine the receiving surface even when the source is above it.
  const spans = joinSpans([
    ...near.map(({ span, size, thin }) => ({
      span: {
        least: span.least.map((value) => value - reach),
        most: span.most.map((value) => value + reach),
      },
      size,
      thin,
    })),
    ...covered.flatMap((round) => (round ? [around(round.place, round.radius)] : [])),
    ...landings.flatMap((places, i) =>
      places.flatMap((place) => (place ? [around(place, spreads[i]!)] : []))),
  ]);
  const divided = spans.length === 0
    ? { ...welded, whole: true }
    : divideNear(welded.positions, welded.indices, spans);
  if (!divided.whole)
    errors.push(missGeometry("surface", "The surface has too many triangles, so the matter over it is drawn coarser than what passes.", {
      path: "$input.presses", value: divided.indices.length / 3, expected: "Fewer places at which matter is laid or taken off",
      fix: "Divide the surface into several, or shorten the time in which it is seen.",
    }));
  const count: number = divided.positions.length / 3;
  const { normals, areas }: ReturnType<typeof measureCorners> = measureCorners(
    divided.positions,
    divided.indices,
  );
  const at: readonly IAutoMovieVector3[] = Array.from(
    { length: count },
    (_, corner) => readCorner(divided.positions, corner),
  );
  const outward: readonly IAutoMovieVector3[] = at.map((_, corner) =>
    readCorner(normals, corner),
  );
  let index: ICorners | undefined;
  function cornersNear(): ICorners {
    if (index === undefined) index = prepareCorners(divided.positions);
    return index;
  }

  /** Depth over each corner before the share that left by itself since, metres. */
  const depths: Float64Array = new Float64Array(count);
  /** The share of `depths` that has not left by itself. */
  let stays: number = 1;
  /** Corners at which the matter ends in a step, because a solid cut it or because the face bears none. */
  const broken: Uint8Array = new Uint8Array(count);
  let laid: number = 0;
  let taken: number = 0;
  for (const [i, { depth, within }] of patches.entries()) {
    if (!within) {
      for (let corner: number = 0; corner < count; ++corner)
        if (bears(corner)) depths[corner] = depths[corner]! + depth;
      continue;
    }
    if (count === 0) continue;
    const middle: number = nearestTo(within.place);
    // Bounded circular patches only affect corners within `within.radius` of `at[middle]`.
    cornersNear().within(pointSpan(at[middle]!), within.radius, (corner) => {
      if (!bears(corner)) return;
      const inside: number = within.radius - awayFrom(middle, corner);
      if (inside > 0)
        depths[corner] = depths[corner]! + Math.min(depth, inside * rims[i]!);
    });
  }

  interface IRow {
    readonly solids: INearSolid[];
    readonly deposits: [IAutoMovieVector3, number, number][];
  }
  const rows: Map<number, IRow> = new Map();
  function rowAt(row: number): IRow | undefined {
    if (row < 0 || row >= seconds.length || !Number.isInteger(row)) return undefined;
    let entry: IRow | undefined = rows.get(row);
    if (entry === undefined) {
      entry = { solids: [], deposits: [] };
      rows.set(row, entry);
    }
    return entry;
  }
  if (patches.length > 0) rowAt(0);
  for (const one of near) rowAt(one.row)?.solids.push(one);
  for (const [i, { places, volumes, offset = 0 }] of lays.entries())
    for (const [local, place] of places.entries()) {
      const volume: number = volumes[local]!;
      if (place && volume > 0)
        rowAt(offset + local)?.deposits.push([place, volume, spreads[i]!]);
    }
  for (let row: number = 0; row < leaves.length && row < seconds.length; ++row)
    if (leaves[row]! > 0) rowAt(row);
  /** The rows at which the depth over a corner is another one than before. */
  const tracks: (readonly [row: number, depth: number])[][] = at.map(() => []);
  /** Corners whose entry in `depths` may have changed since the last row. Those of the patches come first. */
  const changed: Set<number> = new Set();
  /** No entry in `depths` was greater until now. */
  let highest: number = 0;
  /** Cubic metres of all entries in `depths`. */
  let total: number = 0;
  for (let corner: number = 0; corner < count; ++corner) {
    if (depths[corner] === 0) continue;
    changed.add(corner);
    highest = Math.max(highest, depths[corner]!);
    total += depths[corner]! * areas[corner]!;
  }

  /** The rows at which matter left by itself, and what stays of `depths` from each of them on. */
  const thinRows: number[] = [];
  const thinShares: number[] = [];
  /** What is known below each solid that rests, by its box. */
  const rests: Map<ISpan, IRest> = new Map();
  for (const [i, { span }] of near.entries())
    if (near[i + 1]?.span === span && !rests.has(span)) rests.set(span, { clear: new Map(), lays: -1 });
  /** Number of deposits until now. Only they raise a depth. */
  let deposited: number = 0;
  const heaped: boolean = lays.length > 0 || patches.some(({ within }) => within !== null);
  /** Rise over run that heaps may show along an edge. */
  const allowed: number = heaped && repose + UNEVEN < STICKS
    ? tanBinary64((repose + UNEVEN) * DEG2RAD)
    : Infinity;
  /** The square of what they do show. */
  let steepest: number = 0;
  let steepness: ReturnType<typeof prepareSteepness> | undefined;
  for (const row of [...rows.keys()].sort((a, b) => a - b)) {
    const { solids, deposits } = rows.get(row)!;
    if (count > 0)
      for (const [place, volume, spread] of deposits)
        lay(place, volume, spread);
    if (allowed < Infinity && changed.size > 0) {
      steepness ??= prepareSteepness(divided.positions, divided.indices, broken);
      steepest = Math.max(steepest, steepness(depths, changed) * stays * stays);
    }
    for (const { body, place, span } of solids) {
      if (highest === 0) break;
      const rest: IRest | undefined = rests.get(span);
      // What a resting solid left stays clear of it until more is laid.
      if (rest?.lays === deposited) continue;
      const back: IAutoMovieQuaternion = inverse(place.rotation);
      cornersNear().within(span, highest * stays, (corner, point) => {
        const depth: number = depths[corner]! * stays;
        if (depth === 0 || !holdsPoint(span, point, depth)) return;
        const normal: IAutoMovieVector3 = outward[corner]!;
        const clear: number = rest?.clear.get(corner) ?? clearAlong(
          body,
          rotateVector(back, subtract(point, place.position)),
          rotateVector(back, normal),
        );
        rest?.clear.set(corner, clear);
        if (depth <= clear) return;
        const off: number = (depth - clear) * areas[corner]!;
        depths[corner] = clear / stays;
        broken[corner] = 1;
        taken += off;
        total = Math.max(0, total - off / stays);
        changed.add(corner);
      });
      if (rest !== undefined) rest.lays = deposited;
    }
    if (leaves[row]! > 0) leave(row, leaves[row]!);
    for (const corner of changed)
      if ((tracks[corner]!.at(-1)?.[1] ??
        0) !== depths[corner]!)
        tracks[corner]!.push([row, depths[corner]!]);
    changed.clear();
  }
  if (Math.sqrt(steepest) > allowed) {
    const slopes: number = atanBinary64(Math.sqrt(steepest)) * RAD2DEG;
    errors.push(missGeometry("surface", `The matter stands up to ${slopes.toFixed(1)} degrees steep between the corners of the surface, above its repose of ${repose} degrees.`, {
      path: "$input.repose", value: slopes, expected: `At most ${UNEVEN} degrees above the repose`,
      fix: "Divide the surface more evenly, or lay the matter farther from its border and from other matter.",
    }));
  }

  // Only the triangles that ever bear matter are kept.
  const numbers: Int32Array = new Int32Array(count).fill(-1);
  const corners: number[] = [];
  const kept: number[] = [];
  for (let first: number = 0; first < divided.indices.length; first += 3) {
    const a: number = divided.indices[first]!;
    const b: number = divided.indices[first + 1]!;
    const c: number = divided.indices[first + 2]!;
    if (
      tracks[a]!.length === 0 &&
      tracks[b]!.length === 0 &&
      tracks[c]!.length === 0
    )
      continue;
    for (const corner of [a, b, c]) {
      if (numbers[corner]! < 0) numbers[corner] = corners.push(corner) - 1;
      kept.push(numbers[corner]!);
    }
  }

  // Split corners into static (one entry from row 0 onward) and dynamic (changing across rows), so
  // `read(second)` takes `base` as it is and only searches the rows of dynamic corners.
  const cornerCount: number = corners.length;
  const baseDepths: Float64Array = new Float64Array(cornerCount);
  const changes: Set<number> = new Set(thinRows);
  const dynamicSlots: number[] = [];
  const dynamicRows: Uint32Array[] = [];
  const dynamicValues: Float64Array[] = [];
  for (let slot: number = 0; slot < cornerCount; ++slot) {
    const track: readonly (readonly [number, number])[] = tracks[corners[slot]!]!;
    if (track.length === 0) continue;
    if (track.length === 1 && track[0]![0] === 0) {
      baseDepths[slot] = track[0]![1];
      continue;
    }
    dynamicSlots.push(slot);
    const tRows: Uint32Array = new Uint32Array(track.length);
    const tVals: Float64Array = new Float64Array(track.length);
    for (let k: number = 0; k < track.length; ++k) {
      tRows[k] = track[k]![0];
      changes.add(tRows[k]!);
      tVals[k] = track[k]![1];
    }
    dynamicRows.push(tRows);
    dynamicValues.push(tVals);
  }
  const dynamicSlotArray: Int32Array = Int32Array.from(dynamicSlots);
  const clock = prepareSurfaceClock(seconds, changes, false);

  const value: AutoMovieGeometrySurfaceLayer.IPrepared = {
    positions: Float64Array.from(corners.flatMap((corner) => [at[corner]!.x, at[corner]!.y, at[corner]!.z])),
    normals: Float64Array.from(corners.flatMap((corner) => [outward[corner]!.x, outward[corner]!.y, outward[corner]!.z])),
    indices: Uint32Array.from(kept),
    read: (second) => {
      const out: Float32Array = new Float32Array(baseDepths);
      if (changes.size === 0) return out;
      const { row, share } = clock(second);
      const before: number = staysAt(row);
      const after: number = share > 0 ? staysAt(row + 1) : before;
      const even: number = between(before, after, share);
      if (even !== 1)
        for (let slot: number = 0; slot < cornerCount; ++slot)
          out[slot] = baseDepths[slot]! * even;
      for (let d: number = 0; d < dynamicSlotArray.length; ++d) {
        const tRows: Uint32Array = dynamicRows[d]!;
        const tVals: Float64Array = dynamicValues[d]!;
        const last: number = searchSorted(tRows, row, "right") - 1;
        const now: number = last < 0 ? 0 : tVals[last]!;
        const next: number = share > 0 && tRows[last + 1] === row + 1 ? tVals[last + 1]! : now;
        out[dynamicSlotArray[d]!] = between(now * before, next * after, share);
      }
      return out;
    },
    laid,
    taken,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  /** Lay matter around the corner nearest to a place as a round cap that holds exactly the volume. */
  function lay(place: IAutoMovieVector3, volume: number, radius: number): void {
    const middle: number = nearestTo(place);
    const weights: Map<number, number> = new Map();
    let held: number = 0;
    cornersNear().within(pointSpan(at[middle]!), radius, (corner) => {
      const share: number = awayFrom(middle, corner) / radius;
      const weight: number = 1 - share * share;
      if (!(weight > 0)) return;
      weights.set(corner, weight);
      held += weight * areas[corner]!;
    });
    if (!(held > 0)) return;
    laid += volume;
    ++deposited;
    total += volume / stays;
    for (const [corner, weight] of weights) {
      depths[corner] = depths[corner]! + (volume * weight) / held / stays;
      highest = Math.max(highest, depths[corner]!);
      changed.add(corner);
    }
  }

  /** Thin the matter everywhere by the share that leaves. One factor stands for all corners. */
  function leave(row: number, volume: number): void {
    const held: number = total * stays;
    if (held === 0) return;
    const share: number = Math.min(1, volume / held);
    taken += share * held;
    stays *= 1 - share;
    if (stays < FAINT) {
      // Later matter could not be stated before a share of nearly nothing, so the corners take it over.
      for (let corner: number = 0; corner < count; ++corner) {
        if (depths[corner] === 0) continue;
        depths[corner] = depths[corner]! * stays;
        changed.add(corner);
      }
      highest *= stays;
      total *= stays;
      stays = 1;
    }
    thinRows.push(row);
    thinShares.push(stays);
  }

  /** What stays of the entries in `depths` at a row. */
  function staysAt(row: number): number {
    const last: number = searchSorted(thinRows, row, "right") - 1;
    return last < 0 ? 1 : thinShares[last]!;
  }

  /** Whether a face is level enough for a patch. The matter ends in a step where it is not. */
  function bears(corner: number): boolean {
    if (slope === Infinity || dot(outward[corner]!, up) >= least) return true;
    broken[corner] = 1;
    return false;
  }

  /** The corner nearest to a place, the first one of several. */
  function nearestTo(place: IAutoMovieVector3): number {
    const found: ICorners = cornersNear();
    let best: number = 0;
    let least: number = Infinity;
    // The box doubles until it holds a corner that lies no farther than its sides.
    for (let reach: number = found.edge; !(least <= reach); reach *= 2)
      found.within(pointSpan(place), reach, (corner, point) => {
        const away: number = distance(point, place);
        if (away < least || (away === least && corner < best))
          [best, least] = [corner, away];
      });
    return best;
  }

  /** How far a corner is from the middle of a round place, never reached through the body to its far side. */
  function awayFrom(middle: number, corner: number): number {
    return dot(outward[middle]!, outward[corner]!) > 0
      ? distance(at[middle]!, at[corner]!)
      : Infinity;
  }
}

/** Slope from which on matter sticks to every face, degrees. */
const STICKS: number = 90;

/**
 * Degrees by which a heap may stand steeper along an edge, as any other turn may miss.
 *
 * The sum over the corners is the volume of the drawn cap. On right triangles whose longest edge is a third
 * of its radius that is less than the true one by at most 1/81, which steepens a lone deposit by 0.36 degrees.
 */
const UNEVEN: number = VISUAL_APPROXIMATION_POLICY.maxRotationDegrees;

/** What stays below this share is written to the corners, far above the least normal number. */
const FAINT: number = 1e-100;

/** What a solid that rests leaves free. */
interface IRest {
  /** Greatest depth of each corner that stays clear of the solid, metres. */
  readonly clear: Map<number, number>;

  /** Number of deposits when it last took matter off. */
  lays: number;
}

/** The number at a share of the way between two. */
function between(from: number, to: number, share: number): number {
  return from === to ? from : (1 - share) * from + share * to;
}

/** The depth in the middle of a round cap. */
function peakOf(volume: number, radius: number): number {
  return (2 * volume) / (Math.PI * (radius * radius));
}

function sumOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

/** The box that holds one point alone. */
function pointSpan({ x, y, z }: IAutoMovieVector3): ISpan {
  return { least: [x, y, z], most: [x, y, z] };
}

/** The box around a round place with the edges that show its rim. */
function around(
  { x, y, z }: IAutoMovieVector3,
  radius: number,
): { readonly span: ISpan; readonly size: number } {
  return {
    span: {
      least: [x - radius, y - radius, z - radius],
      most: [x + radius, y + radius, z + radius],
    },
    size: 2 * radius / EDGES_ACROSS,
  };
}
