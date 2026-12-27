import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import { leaveLoftStand } from "./leaveLoftStand";
import { listLoftStands } from "./listLoftStands";
import { meetLoftStands } from "./meetLoftStands";
import { openLoftFaces } from "./openLoftFaces";
import { placeOnStand } from "./placeOnStand";
import { prepareLoftSlide } from "./prepareLoftSlide";
import { prepareLoftSpread } from "./prepareLoftSpread";
import { tellLoftSides } from "./tellLoftSides";
import { walkLoftComposition } from "./walkLoftComposition";
import { walkOnStand } from "./walkOnStand";

/** Share of the finest cell within which a vertex lies on the skin. */
const LANDED: number = 0.01;

/** Most steps that bring a vertex onto the skin. A blend is steeper or flatter than a distance by a part only, so two or three do nearly everywhere. ESTIMATE for a narrow pit, where steps are halved. */
const STEPS: number = 12;

/** Most times that the crossings are looked for. ESTIMATE: the shift spreads far with each, so what stays lost after a few does not meet. */
const PASSES: number = 8;

/** Share of the finest cell by which the shifts change at most once the crossings stay. ESTIMATE: landing closes a far wider gap. */
const SETTLED: number = 0.1;

/** Way to a tip, in the cells of its part, within which a vertex stays. ESTIMATE: at least one ring of vertices lies there. */
const TIP: number = 1.5;

/** Pull along a line towards the place on it where a part comes out of another, against the pull towards the line. ESTIMATE: twenty times that of an edge of the net, so the place wanders by little from one pass to the next and yields where the net would fold. */
const HELD: number = 0.2;

/** Least sine between two skins that tells the way of their line. ESTIMATE: a degree and a half, below which a small bend turns it about. */
const CROSSED: number = 0.025;

type Vector = [number, number, number];

/** Shifts of the vertices, and the crossings that are not found from there. */
interface IShifted {
  readonly shifts: Float64Array;
  readonly left: readonly ILoftSkinNet.ICrossing[];
}

const inner = ([a, b, c]: Readonly<Vector>, [x, y, z]: Readonly<Vector>): number => a * x + b * y + c * z;

/** The places on two parts where one comes out of the other, and the line along which they meet there unless the skins look the same or the opposite way. */
function follow(places: readonly [ILoftPlace, ILoftPlace]): { readonly places: readonly ILoftPlace[]; readonly line: Readonly<Vector> | null; readonly volume: 1 } {
  const [{ normal: [a, b, c] }, { normal: [x, y, z] }] = places;
  const line: Readonly<Vector> = [b * z - c * y, c * x - a * z, a * y - b * x];
  const size: number = hypotBinary64(...line);
  // Where a part comes out of another it moves alike on the lines beside each other, however flatly, so it weighs in full.
  return { places, line: size < CROSSED ? null : [line[0] / size, line[1] / size, line[2] / size], volume: 1 };
}

/**
 * Carry a net over the same composition with parts of other sizes and places.
 *
 * The crossings are found anew from their places on the parts. Their shifts spread over
 * the vertices beside them, along and round the skin of each part, and every vertex lands
 * on the skin that joins the parts. The triangles stay, and no part is searched from the
 * whole of it.
 *
 * @returns The vertices, and the crossings at which the skins no longer meet.
 */
export function carryLoftSkinNet(net: ILoftSkinNet, tree: ILoftComposition): {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly lost: readonly ILoftSkinNet.ICrossing[];
} {
  const { indices, count, owners, heights, starts, near, places, thin, crossings } = net;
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
  const slides = stands.map(prepareLoftSlide);
  const sides: readonly (readonly (1 | -1)[])[] = tellLoftSides(tree);
  const alongOf = (id: number): number => places[4 * starts[id]!]!;
  const girths: Float64Array = Float64Array.from(feet, (_, id) => slides[owners[id]!]!.girth(alongOf(id)));
  const ways: Float64Array = Float64Array.from(feet.flatMap(({ turn }, id) => slides[owners[id]!]!.ways(alongOf(id), turn).flat()));
  const spread = prepareLoftSpread({ indices, owners, positions, girths, ways, count });
  /** Vertices beside the tips of their owners, where a skin has nowhere to go. */
  const tips: readonly number[] = Array.from(feet.keys()).filter((id) =>
    slides[owners[id]!]!.range(alongOf(id)).some((length) => Math.abs(length) < TIP * stands[owners[id]!]!.part.solid.detail));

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
    const asked: Float64Array = new Float64Array(2 * count);
    const holds: Float64Array = new Float64Array(3 * count);
    const sums: Float64Array = new Float64Array(count);
    const times: Uint32Array = new Uint32Array(count);
    for (const crossing of known) {
      const { vertices, on, meets, comes } = crossing;
      const own: ILoftStand[] = on.map(({ part }) => stands[part]!);
      // Each part goes with its vertex, and a reflected one on the same part turns the other way round.
      const beside = on.map(({ part, station, turn }) => {
        const lead: number = vertices.find((id) => owners[id] === part)!;
        const id: number = lead % count;
        const flip: number = lead >= count && owners[lead] === owners[id] ? -1 : 1;
        return { along: station, turn, length: ahead ? ahead[2 * id]! : 0, share: ahead ? flip * ahead[2 * id + 1]! / girths[id]! : 0 };
      });
      const before: ILoftPlace[] = beside.map(({ along, turn, length, share }, i) => slides[on[i]!.part]!.slide(along, turn, length, share));
      const from: Readonly<Vector> = before[0]!.at;
      // What comes out of another part all the way round does so once on every line along it. Elsewhere the closest place counts.
      const out = comes && leaveLoftStand({
        slide: slides[on[comes.which]!.part]!, own: own[comes.which]!, other: own[1 - comes.which]!,
        from: beside[comes.which]!, cell: before[1 - comes.which]!.cell, coming: comes, near: LANDED * unit,
      });
      const joined = (one: number, other: number): boolean => {
        const [first, second]: [number, number] = [on[one]!.part, on[other]!.part];
        return sides[first]![second] === 1 && sides[second]![first] === 1;
      };
      const found = out ? follow(comes!.which === 0 ? out.places : [out.places[1], out.places[0]])
        : meets ? meetLoftStands({ stands: own, joined, cells: before.map(({ cell }) => cell), from }) : null;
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
        const now: ILoftPlace = found ? found.places[i]! : walkOnStand(own[i]!, before[i]!.cell, ...from);
        const { part, station, turn } = on[i]!;
        const [length, share] = slides[part]!.between(station, turn, now);
        const round: number = share * girths[id]!;
        // Two skins meet along a line, and a vertex beside it can go anywhere along that.
        const [a, b] = found?.line ? slides[part]!.split(now, found.line) : [0, 0];
        // A part that comes out of another does so far apart on lines beside each other, so the place holds it a little.
        const loose: number = out ? 1 - HELD : 1;
        ++times[id]!;
        sums[id]! += weight;
        holds[3 * id]! += weight * (1 - loose * a * a);
        holds[3 * id + 1]! -= weight * loose * a * b;
        holds[3 * id + 2]! += weight * (1 - loose * b * b);
        // The net knows a crossing to this on either part, so a smaller way is none.
        if (hypotBinary64(length, round) <= 2 * LANDED * unit) continue;
        const free: number = loose * (length * a + round * b);
        asked[2 * id]! += weight * (length - free * a);
        asked[2 * id + 1]! += weight * (round - free * b);
      }
    }
    for (const id of tips) {
      ++times[id]!;
      ++sums[id]!;
      ++holds[3 * id]!;
      ++holds[3 * id + 2]!;
    }
    const shifts: Float64Array = spread({
      least: LANDED * unit, start: ahead,
      wishes: asked.map((v, i) => v / (sums[i >> 1]! || 1)),
      holds: holds.map((v, i) => v / (sums[Math.floor(i / 3)]! || 1)),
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
    // In a narrow pit between two skins a whole step can pass the other one, and is halved until it comes closer.
    let left: number = Infinity;
    let last: Vector = point;
    let way: Vector = [0, 0, 0];
    for (let step: number = 0; step < STEPS && left >= LANDED * unit; ++step) {
      const reading: ILoftComposition.IReading = walkLoftComposition(tree, beside, ...point)!;
      if (Math.abs(reading.distance) >= left) way = [way[0] / 2, way[1] / 2, way[2] / 2];
      else {
        const slope: Vector = [0, 0, 0];
        for (const { weight, reading: { normal } } of reading.parts)
          for (let a: number = 0; a < 3; ++a) slope[a]! += weight * normal[a]!;
        const size: number = hypotBinary64(...slope) || 1;
        const share: number = -reading.distance / size;
        way = [share * slope[0], share * slope[1], share * slope[2]];
        normal = [slope[0] / size, slope[1] / size, slope[2] / size];
        last = point;
        left = Math.abs(reading.distance);
      }
      point = [last[0] + way[0], last[1] + way[1], last[2] + way[2]];
    }
    // A vertex past the plane would turn the faces across it over. A hundredth of a cell is not seen.
    if (total > count) point[0] = Math.max(point[0], LANDED * unit);
    return { point, normal };
  };
  for (let id: number = 0; id < count; ++id) {
    const k: number = 4 * starts[id]!;
    const [length, round]: [number, number] = [shifts[2 * id]!, shifts[2 * id + 1]!];
    if (length || round) feet[id] = slides[owners[id]!]!.slide(places[k]!, places[k + 1]!, length, round / girths[id]!);
    const { at, normal: out } = feet[id]!;
    const height: number = heights[id]!;
    const from: Vector = [at[0] + height * out[0], at[1] + height * out[1], at[2] + height * out[2]];
    const { point, normal } = land(id, from);
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
  }
  reflect();
  // Beside a sharp rim, and at a tip of another form, a few vertices of one face come to lie in a line.
  openLoftFaces({ indices, positions, normals, count, thin, land });
  return { positions, normals, lost };
}
