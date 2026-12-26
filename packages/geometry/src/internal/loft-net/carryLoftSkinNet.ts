import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import { listLoftStands } from "./listLoftStands";
import { meetLoftStands } from "./meetLoftStands";
import { openLoftFaces } from "./openLoftFaces";
import { placeOnStand } from "./placeOnStand";
import { spreadLoftShifts } from "./spreadLoftShifts";
import { walkLoftComposition } from "./walkLoftComposition";
import { walkOnStand } from "./walkOnStand";

/** Share of the finest cell within which a vertex lies on the skin. */
const LANDED: number = 0.01;

/** Most steps that bring a vertex onto the skin. A blend is steeper or flatter than a distance by a part only, so each leaves a part of the way. */
const STEPS: number = 4;

/** Most times that a crossing is looked for. ESTIMATE: the shift spreads far with each, so what stays lost after a few does not meet. */
const PASSES: number = 8;

type Vector = [number, number, number];

/**
 * Carry a net over the same composition with parts of other sizes and places.
 *
 * The crossings are found anew from their places on the parts. Their shifts spread over
 * the vertices beside them, and every vertex lands on the skin that joins the parts. The
 * triangles stay, and no part is searched from the whole of it.
 *
 * @returns The vertices, and the crossings at which the skins no longer meet.
 */
export function carryLoftSkinNet(net: ILoftSkinNet, tree: ILoftComposition): {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly lost: readonly ILoftSkinNet.ICrossing[];
} {
  const { indices, count, owners, heights, starts, near, places, crossings } = net;
  const total: number = owners.length;
  const stands: readonly ILoftStand[] = listLoftStands(tree);
  const unit: number = Math.min(...stands.map(({ part }) => part.solid.detail));

  const positions: Float64Array = new Float64Array(3 * total);
  const normals: Float64Array = new Float64Array(3 * total);
  const reflect = (): void => {
    for (let i: number = 3 * count; i < 3 * total; ++i) {
      const turn: number = i % 3 === 0 ? -1 : 1;
      positions[i] = turn * positions[i - 3 * count]!;
      normals[i] = turn * normals[i - 3 * count]!;
    }
  };
  /** Place on the part of an entry of the lists. */
  const placeOf = (k: number): ILoftPlace => placeOnStand(stands[near[k]!]!, places[4 * k]!, places[4 * k + 1]!);
  const feet: ILoftPlace[] = Array.from({ length: count }, (_, id) => placeOf(starts[id]!));
  feet.forEach(({ at }, id) => positions.set(at, 3 * id));
  reflect();

  /** Vertices beside a crossing, whose shift is known. */
  const held: Uint8Array = new Uint8Array(count);
  const lost: ILoftSkinNet.ICrossing[] = [];
  /**
   * Shift the vertices beside the crossings of so many parts, and spread the shifts that are known
   * so far. A crossing that is not found goes with those beside it, and is looked for again from there.
   */
  const shift = (size: number, ahead: Float64Array | null): Float64Array => {
    let open: readonly ILoftSkinNet.ICrossing[] = crossings.filter(({ on }) => on.length === size);
    for (let times: number = 1;; ++times) {
      const left: ILoftSkinNet.ICrossing[] = [];
      const next: Float64Array = pass(open, ahead, left);
      if (left.length === 0 || left.length === open.length || times === PASSES) {
        lost.push(...left);
        return next;
      }
      [open, ahead] = [left, next];
    }
  };
  const pass = (open: readonly ILoftSkinNet.ICrossing[], ahead: Float64Array | null, left: ILoftSkinNet.ICrossing[]): Float64Array => {
    const next: Float64Array = new Float64Array(3 * count);
    if (ahead) held.forEach((isHeld, id) => {
      if (isHeld) next.set(ahead.subarray(3 * id, 3 * id + 3), 3 * id);
    });
    const met: Uint8Array = new Uint8Array(count);
    for (const crossing of open) {
      const { vertices, on, meets } = crossing;
      const own: ILoftStand[] = on.map(({ part }) => stands[part]!);
      const before: ILoftPlace[] = on.map(({ station, turn }, i) => placeOnStand(own[i]!, station, turn));
      const base: Readonly<Vector> = before[0]!.at;
      const lead: number = vertices.find((id) => owners[id] === on[0]!.part)!;
      // A reflected vertex goes the reflected way.
      const flip: number = lead < count ? 1 : -1;
      const way = (a: number): number => (ahead ? ahead[3 * (lead % count) + a]! : 0);
      const from: Vector = [base[0] + flip * way(0), base[1] + way(1), base[2] + way(2)];
      const found = meets ? meetLoftStands({ stands: own, cells: before.map(({ cell }) => cell), from }) : null;
      if (meets && !found) {
        left.push(crossing);
        continue;
      }
      const now: readonly ILoftPlace[] = found?.places ??
        before.map((place, i) => (i === 0 ? place : walkOnStand(own[i]!, place.cell, ...base)));
      for (const id of vertices) {
        if (id >= count || held[id]) continue;
        const i: number = on.findIndex(({ part }) => part === owners[id]);
        const times: number = ++met[id]!;
        for (let a: number = 0; a < 3; ++a)
          next[3 * id + a]! += (now[i]!.at[a]! - before[i]!.at[a]! - next[3 * id + a]!) / times;
      }
    }
    met.forEach((times, id) => {
      if (times) held[id] = 1;
    });
    spreadLoftShifts({ indices, owners, positions, count, shifts: next, held, least: LANDED * unit });
    return next;
  };
  // A place where three parts meet moves along the crossings that end in it. Those of two
  // parts are looked for where its shift has carried them, so they do not crowd before it.
  const shifts: Float64Array = shift(2, shift(3, null));

  const moves = (id: number): boolean => shifts[3 * id] !== 0 || shifts[3 * id + 1] !== 0 || shifts[3 * id + 2] !== 0;

  /** Bring a vertex from a place near its foot onto the joined skin. */
  const land = (id: number, from: Readonly<Vector>): { readonly point: Vector; readonly normal: Vector } => {
    let point: Vector = [...from];
    let normal: Vector = [0, 0, 0];
    const beside: Parameters<typeof walkLoftComposition>[1] = new Map(
      Array.from(near.subarray(starts[id]!, starts[id + 1]!), (other, i) => {
        const k: number = starts[id]! + i;
        return [stands[other]!.part, {
          stand: stands[other]!, hold: places[4 * k + 2]!, fold: places[4 * k + 3]!,
          cell: (i === 0 ? feet[id]! : placeOf(k)).cell,
        }];
      }),
    );
    for (let step: number = 0; step < STEPS; ++step) {
      const reading: ILoftComposition.IReading = walkLoftComposition(tree, beside, ...point)!;
      const slope: Vector = [0, 0, 0];
      for (const { weight, reading: { normal } } of reading.parts)
        for (let a: number = 0; a < 3; ++a) slope[a]! += weight * normal[a]!;
      const size: number = hypotBinary64(...slope) || 1;
      const way: number = reading.distance / size;
      point = [point[0] - way * slope[0], point[1] - way * slope[1], point[2] - way * slope[2]];
      normal = [slope[0] / size, slope[1] / size, slope[2] / size];
      if (Math.abs(reading.distance) < LANDED * unit) break;
    }
    // A vertex past the plane would turn the faces across it over. A hundredth of a cell is not seen.
    if (total > count) point[0] = Math.max(point[0], LANDED * unit);
    return { point, normal };
  };
  for (let id: number = 0; id < count; ++id) {
    if (moves(id)) {
      const { cell, at } = feet[id]!;
      feet[id] = walkOnStand(stands[owners[id]!]!, cell, at[0] + shifts[3 * id]!, at[1] + shifts[3 * id + 1]!, at[2] + shifts[3 * id + 2]!);
    }
    const { at, normal: out } = feet[id]!;
    const height: number = heights[id]!;
    const { point, normal } = land(id, [at[0] + height * out[0], at[1] + height * out[1], at[2] + height * out[2]]);
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
  }
  reflect();
  // Beside a sharp rim a few vertices of one face come to lie in a line.
  openLoftFaces({ indices, positions, normals, count, moves, land });
  return { positions, normals, lost };
}
