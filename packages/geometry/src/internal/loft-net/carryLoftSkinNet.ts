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

/** Most times that the crossings are looked for. ESTIMATE: the shift spreads far with each, so what stays lost after a few does not meet. */
const PASSES: number = 8;

/** Share of the finest cell by which the shifts change at most once the crossings stay. ESTIMATE: landing closes a far wider gap. */
const SETTLED: number = 0.1;

type Vector = [number, number, number];

/** Shifts of the vertices, and the crossings that are not found from there. */
interface IShifted {
  readonly shifts: Float64Array;
  readonly left: readonly ILoftSkinNet.ICrossing[];
}

const inner = ([a, b, c]: Readonly<Vector>, [x, y, z]: Readonly<Vector>): number => a * x + b * y + c * z;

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

  /**
   * Shift the vertices beside some crossings, and look for the crossings again from there until they
   * stay. A crossing that is not found goes with those beside it meanwhile.
   */
  const settle = (known: readonly ILoftSkinNet.ICrossing[], start: Float64Array | null): IShifted => {
    let ahead: Float64Array | null = start;
    for (let round: number = 1;; ++round) {
      const next: IShifted = pass(known, ahead);
      const change: number = next.shifts.reduce((most, v, i) => Math.max(most, Math.abs(v - (ahead ? ahead[i]! : 0))), 0);
      if (change <= SETTLED * unit || round === PASSES) return next;
      ahead = next.shifts;
    }
  };
  /** Spread the shifts that some crossings ask of the vertices beside them, and tell which are not found. */
  const pass = (known: readonly ILoftSkinNet.ICrossing[], ahead: Float64Array | null): IShifted => {
    const left: ILoftSkinNet.ICrossing[] = [];
    // All are summed by weight.
    const asked: Float64Array = new Float64Array(3 * count);
    const holds: Float64Array = new Float64Array(6 * count);
    const sums: Float64Array = new Float64Array(count);
    const times: Uint32Array = new Uint32Array(count);
    for (const crossing of known) {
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
      for (const id of vertices) {
        if (id >= count) continue;
        const i: number = on.findIndex(({ part }) => part === owners[id]);
        // The flatter two skins cross, the farther a small height moves the place and the less it is seen.
        // A part that lies on others asks for nothing, and they follow it as far as they look the same way.
        const facing: number = found || i === 0 ? 0 : Math.max(0, inner(before[0]!.normal, before[i]!.normal));
        const weight: number = found ? found.volume * found.volume : facing * facing;
        if (weight === 0) continue;
        const now: Readonly<Vector> = (found ? found.places[i]! : walkOnStand(own[i]!, before[i]!.cell, ...from)).at;
        const [x, y, z]: Readonly<Vector> = before[i]!.at;
        const move: Vector = [now[0] - x, now[1] - y, now[2] - z];
        // Two skins meet along a line, and a vertex beside it can go anywhere along that.
        const line: Readonly<Vector> = found?.line ?? [0, 0, 0];
        const along: number = inner(move, line);
        ++times[id]!;
        sums[id]! += weight;
        let entry: number = 6 * id;
        for (let a: number = 0; a < 3; ++a)
          for (let b: number = a; b < 3; ++b) holds[entry++]! += weight * ((a === b ? 1 : 0) - line[a]! * line[b]!);
        // The net knows a crossing to this on either part, so a smaller way is none.
        if (hypotBinary64(...move) > 2 * LANDED * unit) move.forEach((v, a) => {
          asked[3 * id + a]! += weight * (v - along * line[a]!);
        });
      }
    }
    const shifts: Float64Array = spreadLoftShifts({
      indices, owners, positions, count, least: LANDED * unit, start: ahead,
      wishes: asked.map((v, i) => v / (sums[Math.floor(i / 3)]! || 1)),
      holds: holds.map((v, i) => v / (sums[Math.floor(i / 6)]! || 1)),
      weights: sums.map((sum, id) => sum / (times[id]! || 1)),
    });
    return { shifts, left };
  };
  // A place where three parts meet moves along the crossings that end in it. Those of two
  // parts are looked for where its shift has carried them, so they do not crowd before it.
  // What lies on another part takes the skin below along at last, once it has its own shift.
  const meeting: readonly ILoftSkinNet.ICrossing[] = crossings.filter(({ meets }) => meets);
  const { shifts: met, left: lost } = settle(meeting, settle(meeting.filter(({ on }) => on.length === 3), null).shifts);
  const shifts: Float64Array = meeting.length === crossings.length ? met : pass(crossings, met).shifts;

  /** Vertices that leave the place that the net knows, by a shift or because the join beside them has become another. */
  const moved: Uint8Array = Uint8Array.from({ length: count }, (_, id) => (shifts[3 * id] || shifts[3 * id + 1] || shifts[3 * id + 2] ? 1 : 0));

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
    if (moved[id]) {
      const { cell, at } = feet[id]!;
      feet[id] = walkOnStand(stands[owners[id]!]!, cell, at[0] + shifts[3 * id]!, at[1] + shifts[3 * id + 1]!, at[2] + shifts[3 * id + 2]!);
    }
    const { at, normal: out } = feet[id]!;
    const height: number = heights[id]!;
    const from: Vector = [at[0] + height * out[0], at[1] + height * out[1], at[2] + height * out[2]];
    const { point, normal } = land(id, from);
    if (hypotBinary64(point[0] - from[0], point[1] - from[1], point[2] - from[2]) > 2 * LANDED * unit) moved[id] = 1;
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
  }
  reflect();
  // Beside a sharp rim a few vertices of one face come to lie in a line.
  openLoftFaces({ indices, positions, normals, count, moves: (id) => moved[id] === 1, land });
  return { positions, normals, lost };
}
