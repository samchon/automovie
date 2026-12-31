import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftCarryTrace } from "./ILoftCarryTrace";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimOffset } from "./ILoftRimOffset";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";
import { cellOnStand } from "./cellOnStand";
import { followLoftRim } from "./followLoftRim";
import { landFromLoftEdges } from "./landFromLoftEdges";
import { leaveLoftStand } from "./leaveLoftStand";
import { listLoftStandsFromParts } from "./listLoftStandsFromParts";
import { loftRimPair } from "./loftRimPair";
import { meetLoftStands } from "./meetLoftStands";
import { openLoftFaces } from "./openLoftFaces";
import { placeOnStand } from "./placeOnStand";
import { prepareLoftSlide } from "./prepareLoftSlide";
import { prepareLoftSpread } from "./prepareLoftSpread";
import { prepareLoftTreeIndex } from "./prepareLoftTreeIndex";
import { slopeLoftRim } from "./slopeLoftRim";
import { stretchLoftRim } from "./stretchLoftRim";
import { tellLoftLift } from "./tellLoftLift";
import { turnLoftRim } from "./turnLoftRim";
import { walkLoftComposition } from "./walkLoftComposition";
import { walkOnStand } from "./walkOnStand";

/**
 * Carry a net over the same composition with parts of other sizes and places.
 *
 * Where a part comes out of another, the rim is found on the lines along it, and its crossings
 * keep their shares of the way round. The others are found anew from their places on the parts.
 * Their shifts spread over the vertices beside them, along and round the skin of each part, and
 * every vertex lands on the skin that joins the parts. The triangles stay, and no part is
 * searched from the whole of it.
 *
 * @returns The vertices, and the crossings at which the skins no longer meet.
 */
export function carryLoftSkinNet(
  net: ILoftSkinNet, tree: ILoftComposition,
  trace?: ILoftCarryTrace & {
    readonly offset?: (id: number, reading: ILoftRimOffset) => void;
    readonly transverse?: (place: ILoftPlace) => void;
    /** Called when what a crossing asks of its vertices is worked out, and when a vertex is placed on the parts beside its own. */
    readonly ask?: (crossing: ILoftSkinNet.ICrossing) => void;
    readonly beside?: (id: number) => void;
    /** Signed readings on the way from a shifted foot to its first landing. */
    readonly projection?: (id: number, point: Readonly<Vector>, distance: number) => void;
    readonly open?: Parameters<typeof openLoftFaces>[0]["observe"];
    readonly meeting?: (
      crossing: ILoftSkinNet.ICrossing, seed: Readonly<Vector> | null, found: ReturnType<typeof meetLoftStands>,
    ) => void;
  },
  treeIndex: ILoftTreeIndex = prepareLoftTreeIndex(tree),
): {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly charts: Float64Array;
  readonly residual: { readonly distance: number; readonly vertex: number };
  /** A vertex of every face that stays thin or turned over, where the net does not, after all vertices round it made room. */
  readonly pressed: readonly number[];
  readonly lost: readonly ILoftSkinNet.ICrossing[];
} {
  const { indices, count, owners, heights, starts, near, places, thin, crossings, rims } = net;
  const total: number = owners.length;
  const stands: readonly ILoftStand[] = listLoftStandsFromParts(treeIndex.parts);
  const { graph, walks, opposite } = net;
  const radii: readonly number[] = treeIndex.radii;
  const unit = stands.reduce(
    (least, { part }) => Math.min(least, part.solid.detail),
    Infinity,
  );
  const charts = new Float64Array(2 * total);
  const misses = new Float64Array(count);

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
  const placeOf = (k: number): ILoftPlace => placeOnStand(
    stands[near[k]!]!,
    places[4 * k]!,
    places[4 * k + 1]!,
  );
  const feet: ILoftPlace[] = Array.from({ length: count }, (_, id) =>
    placeOf(starts[id]!),
  );
  feet.forEach(({ at }, id) => positions.set(at, 3 * id));
  reflect();
  const slides = stands.map(prepareLoftSlide);
  const alongOf = (id: number): number => places[4 * starts[id]!]!;
  const girths: Float64Array = Float64Array.from(feet, (_, id) =>
    slides[owners[id]!]!.girth(alongOf(id)),
  );
  let spread: ReturnType<typeof prepareLoftSpread> | undefined;
  /** Vertices beside the tips of their owners, where a skin has nowhere to go. */
  const tips: readonly number[] = Array.from(feet.keys()).filter((id) =>
    slides[owners[id]!]!.range(alongOf(id)).some(
      (length) => Math.abs(length) < TIP * stands[owners[id]!]!.part.solid.detail,
    ),
  );

  /** Crossings whose places on the rim of a part are known, wherever their vertices are. */
  const placed: Map<ILoftSkinNet.ICrossing, NonNullable<ReturnType<typeof meetLoftStands>>> = new Map();
  const still = new Set<ILoftSkinNet.ICrossing>();
  /** For those crossings, how the rim turns there on each of the parts. */
  const turns: Map<ILoftSkinNet.ICrossing, readonly ReturnType<typeof turnLoftRim>[number][]> = new Map();
  /** Which of the parts that meet at a crossing a vertex belongs to. */
  const seatOf = ({ on }: ILoftSkinNet.ICrossing, id: number): number => {
    let i: number = 0;
    while (on[i]!.part !== owners[id]) ++i;
    return i;
  };
  /** Ways from a crossing to places on each of its parts, prepared when the first is asked for. */
  const prepared: Map<ILoftSkinNet.ICrossing, readonly ReturnType<(typeof slides)[number]["from"]>[]> = new Map();
  const waysOf = (crossing: ILoftSkinNet.ICrossing) => {
    let ways = prepared.get(crossing);
    if (!ways) prepared.set(crossing, ways = crossing.on.map(({ part, station, turn }) => slides[part]!.from(station, turn)));
    return ways;
  };
  /** Measure distance from a crossing to a vertex before evaluating rim turn offsets. */
  const measureFollow = (
    id: number,
    crossing: ILoftSkinNet.ICrossing,
  ): { readonly seat: number; readonly was: readonly [number, number]; readonly far: number } => {
    const seat: number = seatOf(crossing, id);
    const was: readonly [number, number] = waysOf(crossing)[seat]!(feet[id]!);
    return { seat, was, far: hypotBinary64(was[0], was[1] * girths[id]!) };
  };
  /** Compute rim-turned shift from an already measured crossing offset. */
  const shiftFrom = (
    id: number,
    crossing: ILoftSkinNet.ICrossing,
    seat: number,
    was: readonly [number, number],
  ): readonly [number, number] => {
    if (still.has(crossing)) return [0, 0];
    const observe = trace?.offset;
    const goes = turns.get(crossing)![seat]!(
      was, observe && ((reading) => observe(id, reading)),
    );
    return [goes[0] - was[0], goes[1] - was[1]];
  };
  /** How far a vertex stands from such a crossing, and its length along and share round to where the rim takes it. */
  const follow = (
    id: number,
    crossing: ILoftSkinNet.ICrossing,
  ): { readonly far: number; readonly shift: readonly [number, number] } => {
    const { seat, was, far } = measureFollow(id, crossing);
    return { far, shift: shiftFrom(id, crossing, seat, was) };
  };
  /** Vertices in the rings beside a rim. Spread evenly alone, those round a bend of it would come to lie within its loop. */
  const led: { readonly id: number; readonly weight: number; readonly shift: readonly [number, number] }[] = [];
  /** Where the other crossings were found last. One that is not found from where its vertices have gone stays there, or it would come and go from pass to pass. */
  const reached: typeof placed = new Map();
  /** Cached lead vertices, reflection signs, and stands per crossing, prepared once on first meeting. */
  const crossingMeta: Map<
    ILoftSkinNet.ICrossing,
    {
      readonly ids: Int32Array;
      readonly flips: Int8Array;
      readonly stands: readonly ILoftStand[];
    }
  > = new Map();
  const metaOf = (crossing: ILoftSkinNet.ICrossing) => {
    let meta = crossingMeta.get(crossing);
    if (!meta) {
      const { vertices, on } = crossing;
      const ids: Int32Array = new Int32Array(on.length);
      const flips: Int8Array = new Int8Array(on.length);
      const onStands: ILoftStand[] = new Array<ILoftStand>(on.length);
      for (let i: number = 0; i < on.length; ++i) {
        const part: number = on[i]!.part;
        onStands[i] = stands[part]!;
        let lead: number = vertices[0]!;
        for (let v: number = 0; v < vertices.length; ++v) {
          if (owners[vertices[v]!] === part) {
            lead = vertices[v]!;
            break;
          }
        }
        const id: number = lead % count;
        ids[i] = id;
        flips[i] = lead >= count && owners[lead] === owners[id] ? -1 : 1;
      }
      meta = { ids, flips, stands: onStands };
      crossingMeta.set(crossing, meta);
    }
    return meta;
  };
  /** The places of a crossing off the rims where its vertices have been shifted to, and where the skins meet from there. */
  const meet = (crossing: ILoftSkinNet.ICrossing, ahead: Float64Array | null): {
    readonly before: readonly ILoftPlace[];
    readonly found: ReturnType<typeof meetLoftStands>;
  } => {
    const { on, meets } = crossing;
    const { ids, flips, stands: onStands } = metaOf(crossing);
    // Each part goes with its vertex, and a reflected one on the same part turns the other way round.
    const before: ILoftPlace[] = new Array<ILoftPlace>(on.length);
    for (let i: number = 0; i < on.length; ++i) {
      const { part, station, turn } = on[i]!;
      const id: number = ids[i]!;
      before[i] = slides[part]!.slide(
        station,
        turn,
        ahead ? ahead[2 * id]! : 0,
        ahead ? flips[i]! * ahead[2 * id + 1]! / girths[id]! : 0,
      );
    }
    const joined = (one: number, other: number): boolean => {
      const [first, second]: [number, number] = [
        on[one]!.part,
        on[other]!.part,
      ];
      return treeIndex.side(first, second) === 1 && treeIndex.side(second, first) === 1;
    };
    if (!meets) return { before, found: null };
    // It stood over its feet, where the gap between the skins is filled. Skins that cross flatly
    // meet to the same precision at places far apart, so another start would find another place.
    const { at: [x, y, z], normal: [a, b, c] } = before[crossing.comes?.which ?? 0]!;
    const from: Readonly<Vector> = [x + crossing.lift * a, y + crossing.lift * b, z + crossing.lift * c];
    const found = meetLoftStands({
      stands: onStands,
      joined,
      cells: before.map(({ cell }) => cell),
      holds: crossing.holds,
      from,
    });
    trace?.meeting?.(crossing, from, found);
    if (found) reached.set(crossing, found);
    return { before, found: found ?? reached.get(crossing) ?? null };
  };

  /** What the crossings on the rims ask of their vertices. Neither they nor the feet move, so it holds for every pass. */
  const asks: Map<ILoftSkinNet.ICrossing, readonly IAsk[]> = new Map();
  /** What a crossing asks of its vertices, or null where it is not found. One off the rims asks nothing of those that a rim holds. */
  const ask = (
    crossing: ILoftSkinNet.ICrossing, ahead: Float64Array | null, firm: ReadonlySet<number>,
  ): readonly IAsk[] | null => {
    const told = asks.get(crossing);
    if (told) return told;
    trace?.ask?.(crossing);
    const { vertices, on, meets } = crossing;
    const given = placed.get(crossing);
    const { before, found } = given ? { before: null, found: given } : meet(crossing, ahead);
    if (meets && !found) return null;
    const wanted: IAsk[] = [];
    for (const id of vertices) {
      if (id >= count || firm.has(id) && !given) continue;
      const i: number = seatOf(crossing, id);
      // The flatter two skins cross, the farther a small height moves the place and the less it is seen.
      // A part that lies on others asks for nothing, and they follow it as far as they look the same way.
      const facing: number = found || i === 0
        ? 0
        : Math.max(0, inner(before![0]!.normal, before![i]!.normal));
      const weight: number = found
        ? found.volume * found.volume
        : facing * facing;
      if (weight === 0) continue;
      const { part } = on[i]!;
      const now: ILoftPlace = found
        ? found.places[i]!
        : walkOnStand(stands[part]!, before![i]!.cell, ...before![0]!.at);
      const [length, share]: readonly [number, number] = still.has(crossing)
        ? [0, 0]
        : turns.has(crossing) ? follow(id, crossing).shift : waysOf(crossing)[i]!(now);
      const round: number = share * girths[id]!;
      // Two skins meet along a line, and a vertex beside it can go anywhere along that.
      const [a, b] = found?.line
        ? slides[part]!.split(now, found.line)
        : [0, 0];
      const free: number = length * a + round * b;
      wanted.push({
        id, weight, holds: [weight * (1 - a * a), -weight * a * b, weight * (1 - b * b)],
        // The net knows a crossing to this on either part, so a smaller way is none.
        shift: hypotBinary64(length, round) <= 2 * LANDED * unit
          ? null
          : [weight * (length - free * a), weight * (round - free * b)],
      });
    }
    if (given) asks.set(crossing, wanted);
    return wanted;
  };

  // A place on a rim is sure, and those beside it are as far apart as they were, in the measure of the rim. So nothing pulls a vertex off it.
  // Only beside a place of three parts several rims ask for different ways, and the net between them has to give way.
  const buildFirm = (known: readonly ILoftSkinNet.ICrossing[]): Set<number> => {
    const firm: Set<number> = new Set();
    for (let i: number = 0; i < known.length; ++i) {
      const crossing: ILoftSkinNet.ICrossing = known[i]!;
      if (!placed.has(crossing)) continue;
      for (const id of crossing.vertices) firm.add(id);
    }
    for (let i: number = 0; i < known.length; ++i) {
      const { vertices, meets, on } = known[i]!;
      if (meets && on.length === 3)
        for (const id of vertices) firm.delete(id);
    }
    return firm;
  };
  /**
   * Shift the vertices beside some crossings, and look for the crossings again from there until they
   * stay. A crossing that is not found goes with those beside it meanwhile.
   */
  const settle = (
    known: readonly ILoftSkinNet.ICrossing[],
    start: Float64Array | null,
  ): IShifted => {
    const firm: Set<number> = buildFirm(known);
    const allPlaced: boolean = known.every((crossing) => placed.has(crossing));
    let ahead: Float64Array | null = start;
    for (let round: number = 1;; ++round) {
      const next: IShifted = pass(known, ahead, firm);
      const change: number = next.shifts.reduce(
        (most, v, i) => Math.max(most, Math.abs(v - (ahead ? ahead[i]! : 0))),
        0,
      );
      // What is on a known rim is not looked for again.
      if (change <= SETTLED * unit || round === PASSES || allPlaced)
        return next;
      ahead = next.shifts;
    }
  };
  /** Spread the shifts that some crossings ask of the vertices beside them, and tell which are not found. */
  const pass = (
    known: readonly ILoftSkinNet.ICrossing[],
    ahead: Float64Array | null,
    firm: ReadonlySet<number> = buildFirm(known),
  ): IShifted => {
    const left: ILoftSkinNet.ICrossing[] = [];
    // All are summed by weight.
    const asked: Float64Array = new Float64Array(2 * count);
    const holds: Float64Array = new Float64Array(3 * count);
    const sums: Float64Array = new Float64Array(count);
    const times: Uint32Array = new Uint32Array(count);
    for (const crossing of known) {
      const wanted = ask(crossing, ahead, firm);
      if (!wanted) left.push(crossing);
      else for (const { id, weight, holds: held, shift } of wanted) {
        ++times[id]!;
        sums[id]! += weight;
        held.forEach((v, k) => { holds[3 * id + k]! += v; });
        if (!shift) continue;
        asked[2 * id]! += shift[0];
        asked[2 * id + 1]! += shift[1];
      }
    }
    for (const { id, weight, shift } of led) {
      if (times[id]! > 0) continue;
      ++times[id]!;
      sums[id]! += weight;
      holds[3 * id]! += weight;
      holds[3 * id + 2]! += weight;
      asked[2 * id]! += weight * shift[0];
      asked[2 * id + 1]! += weight * shift[1] * girths[id]!;
    }
    for (const id of tips) {
      if (firm.has(id)) continue;
      ++times[id]!;
      ++sums[id]!;
      ++holds[3 * id]!;
      ++holds[3 * id + 2]!;
    }
    if (ahead === null && !asked.some((value) => value !== 0))
      return { shifts: asked, left };
    for (let id = 0; id < count; ++id) {
      const sum = sums[id]!;
      if (sum) {
        asked[2 * id]! /= sum;
        asked[2 * id + 1]! /= sum;
        for (let k = 0; k < 3; ++k) holds[3 * id + k]! /= sum;
      }
      sums[id] = firm.has(id) ? Infinity : sum / (times[id]! || 1);
    }
    spread ??= prepareLoftSpread({
      indices, owners, positions, girths, count, graph,
      ways: (id) => slides[owners[id]!]!.ways(alongOf(id), feet[id]!.turn),
    });
    // Faces that it leaves pressed are opened on the skin, so only what is thin there counts.
    const { shifts } = spread({
      least: LANDED * unit,
      start: ahead,
      wishes: asked,
      holds,
      weights: sums,
    });
    return { shifts, left };
  };
  // A place where three parts meet moves along the crossings that end in it. Those of two
  // parts are looked for where its shift has carried them, so they do not crowd before it.
  // What lies on another part takes the skin below along at last, once it has its own shift.
  const meeting: readonly ILoftSkinNet.ICrossing[] = crossings.filter(
    ({ meets }) => meets,
  );
  const triples = meeting.filter(({ on }) => on.length === 3);
  const first = triples.length ? settle(triples, null).shifts : null;
  // A complete source pair can lose an arc on the target. Check every stretch
  // before pinning any crossing so the whole open pair can spread together.
  let partial: Set<string> | undefined;
  const stretch = (rim: ILoftSkinNet.IRim) => {
    const { comes, on: both } = crossings[rim.order.find(
      (i) => crossings[i]!.comes,
    )!]!;
    const { which, ahead, side } = comes!;
    const [part, other]: [number, number] = [
      both[which]!.part,
      both[1 - which]!.part,
    ];
    const found = stretchLoftRim({
      rim,
      far: unit,
      between: (from, to, holds, share) =>
        followLoftRim([stands[part]!, stands[other]!], side === 1 && treeIndex.side(other, part) === 1, unit, from, to, holds, share),
      same: (met, i) =>
        [part, other].every((one, j) => {
          const { station, turn } = crossings[rim.order[i]!]!.on.find((place) => place.part === one)!;
          const slide = slides[one]!;
          const [length, share] = slide.between(station, turn, met.places[j]!);
          return hypotBinary64(length, share * slide.girth(station)) <= 2 * LANDED * unit;
        }),
      lines: rim.order.map((i) => {
        const crossing: ILoftSkinNet.ICrossing = crossings[i]!;
        const [here, there] = [part, other].map((one) => crossing.on.findIndex((
          place,
        ) => place.part === one)) as [number, number];
        const { station, turn } = crossing.on[here]!;
        const cell: number = cellOnStand(
          stands[other]!,
          crossing.on[there]!.station,
          crossing.on[there]!.turn,
        );
        const met = crossing.on.length === 3
          ? meet(crossing, first).found
          : null;
        const holds = crossing.holds && [crossing.holds[here]!, crossing.holds[there]!] as const;
        return met
          ? {
              along: station,
              turn: met.places[here]!.turn,
              cell,
              holds,
              met: {
                at: met.at,
                places: [met.places[here]!, met.places[there]!],
              },
            }
          : { along: station, turn, cell, holds, met: null };
      }),
      leave: (along, turn, cell, holds, beside) =>
        leaveLoftStand({
          beside,
          slide: slides[part]!,
          own: stands[part]!,
          other: stands[other]!,
          from: { along, turn, length: 0, share: 0 },
          cell,
          holds,
          coming: { ahead, side },
          near: LANDED * unit,
        }),
    });
    if (!found && !rim.closed) (partial ??= new Set()).add(loftRimPair(part, other));
    return { part, other, which, found };
  };
  // A closed loop is independent. Keep its samples only while placing it.
  const open = rims.map((rim) => rim.closed ? undefined : stretch(rim));
  for (const [index, rim] of rims.entries()) {
    const { part, other, which, found } = open[index] ?? stretch(rim);
    if (!found || (!rim.closed && partial?.has(loftRimPair(part, other)))) continue;
    const slopes = new Map<ILoftPlace, readonly [number, number]>();
    const transverse = (
      one: number, i: 0 | 1, pair: readonly [ILoftPlace, ILoftPlace],
    ): readonly [number, number] => {
      const foot = pair[i];
      const known = slopes.get(foot);
      if (known) return known;
      const result = slopeLoftRim(slides[one]!, i, pair);
      slopes.set(foot, result);
      trace?.transverse?.(foot);
      return result;
    };
    const [own, others] = found.still
      ? []
      : ([[part, 0], [other, 1]] as const).map(([one, i]) =>
          turnLoftRim({
            rim,
            samples: rim.samples.map(({ way, on }) => ({ way, ...on[i] })),
            facing: rim.facing,
            slide: slides[one]!,
            near: unit,
            precision: LANDED * unit,
            stretch: found.stretch,
            lines: rim.order.map(
              (k) => crossings[k]!.on.find((place) => place.part === one)!,
            ),
            at: (way, transverseNeeded) => {
              const { low, high, share } = found.at(way);
              const bounds = { low: low.places[i], high: high.places[i], share };
              if (!transverseNeeded) return bounds;
              const a = transverse(one, i, low.places);
              const b = transverse(one, i, high.places);
              return {
                ...bounds,
                across: [a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1])],
              };
            },
          }),
        );
    found.places.forEach(({ at, places: [here, there] }, i) => {
      const crossing: ILoftSkinNet.ICrossing = crossings[rim.order[i]!]!;
      // An end between three parts is found by itself.
      if (crossing.on.length !== 2) return;
      placed.set(crossing, { at, volume: 1, line: null, places: which === 0 ? [here, there] : [there, here] });
      trace?.meeting?.(crossing, null, placed.get(crossing)!);
      if (found.still) still.add(crossing);
      else turns.set(crossing, which === 0 ? [own![i]!, others![i]!] : [others![i]!, own![i]!]);
    });
  }
  let ring: Map<number, ILoftSkinNet.ICrossing[]> = new Map();
  for (const crossing of placed.keys())
    for (const id of crossing.vertices)
    if (
    id <
    count
  )
  {
    const known = ring.get(id);
    if (known) known.push(crossing);
    else ring.set(id, [crossing]);
  }
  const seen: Set<number> = new Set(ring.keys());
  for (
    let [k, weight]: [number, number] = [0, LED];
    k < RINGS && ring.size > 0;
    ++k, weight *= LED
  ) {
    // Each goes by the crossing that is closest to it of those that lead its neighbours.
    // Defer evaluating rim turn offsets until the single closest crossing wins for each vertex.
    const next: Map<
      number,
      { readonly seat: number; readonly was: readonly [number, number]; readonly far: number; readonly crossing: ILoftSkinNet.ICrossing }
    > = new Map();
    const around: number[] = [];
    for (const id of ring.keys()) for (
      let j = graph.starts[id]!;
      j < graph.starts[id +
      1]!;
      ++j
    ) {
      const f = graph.incident[j]!;
      around.push(
        indices[f] === id ? f : indices[f + 1] === id ? f + 1 : f + 2,
      );
    }
    // A tie goes to the first corner in the original mesh.
    for (const f of around.sort((a, b) => a - b)) for (
      const crossing of
      ring.get(indices[f]!)!
    ) for (
      const step of
      [1, 2]
    ) {
      const id: number = indices[f - f % 3 + (f + step) % 3]!;
      if (id >= count || seen.has(id) || owners[id] !== owners[indices[f]!])
        continue;
      const measured = measureFollow(id, crossing);
      if (measured.far < (next.get(id)?.far ?? Infinity))
        next.set(id, { ...measured, crossing });
    }
    ring = new Map();
    for (const [id, { crossing, seat, was }] of next) {
      seen.add(id);
      ring.set(id, [crossing]);
      led.push({ id, weight, shift: shiftFrom(id, crossing, seat, was) });
    }
  }
  const met: IShifted = meeting.length
    ? settle(meeting, first)
    : { shifts: new Float64Array(2 * count), left: [] };
  const { shifts, left: lost } =meeting.length === crossings.length
    ? met
    : pass(crossings, met.shifts);

  /** Heights over the skins, which grow beside a crossing where the gap between two of them is filled higher than before. */
  const raised: Float64Array = heights.slice();
  const beside: Uint32Array = new Uint32Array(count);
  const lifts: readonly number[] = meeting.map((crossing) => {
    if (still.has(crossing)) return 0;
    const found = placed.get(crossing) ?? reached.get(crossing);
    return found
      ? tellLoftLift(found.places, crossing.comes) - crossing.lift
      : 0;
  });
  for (const { vertices } of meeting)
    for (const id of vertices) if (id < count) ++beside[id]!;
  for (const [i, { vertices }] of meeting.entries())
    for (const id of vertices)
    if (
    id <
    count
  )
    raised[id]! += lifts[i]! / beside[id]!;

  /** Places of a vertex on the parts beside its own, from its first landing on. */
  const arounds: (readonly ILoftPlace[] | undefined)[] = new Array<undefined>(count);
  /** Bring a vertex from a place near its foot onto the joined skin. */
  const land = (
    id: number,
    from: Readonly<Vector>,
    start?: "initial" | "edge",
  ): { readonly point: Vector; readonly normal: Vector; readonly landed: boolean; readonly accept: () => void } => {
    // A vertex past the plane would turn the faces across it over. A hundredth of a cell is not seen.
    const hold = ([x, y, z]: Readonly<Vector>): Vector => [
      total > count ? Math.max(x, LANDED * unit) : x,
      y,
      z,
    ];
    let point: Vector = hold(from);
    let normal: Vector = [0, 0, 0];
    let owner = feet[id]!;
    // Start on the last accepted cells. The original cells can lead back to
    // another sheet after the first projection crosses a narrow junction.
    let around = arounds[id];
    if (!around) {
      trace?.beside?.(id);
      around = Array.from({ length: starts[id + 1]! - starts[id]! - 1 }, (_, i) => placeOf(starts[id]! + i + 1));
      arounds[id] = around;
    }
    const beside = Array.from(
      near.subarray(starts[id]!, starts[id + 1]!),
      (other, i) => {
        const k = starts[id]! + i;
        return {
          stand: stands[other]!,
          hold: places[4 * k + 2]!,
          fold: places[4 * k + 3]!,
          place: i === 0 ? owner : around[i - 1]!,
        };
      },
    );
    const program = walks.programs[walks.program[id]!]!;
    // The signed distance can change faster than a unit normal step across a filled gap.
    // Keep the first crossing, as in contourLoftComposition, instead of stepping back across it.
    let left: number = Infinity;
    let last: Vector = point;
    let signed: number = 0;
    let bracket: { one: Vector; a: number; two: Vector; b: number; probes: number } | undefined;
    let way: Vector = [0, 0, 0];
    for (let step: number = 0; step < STEPS && left >= LANDED * unit; ++step) {
      const reading: ILoftComposition.IReading = walkLoftComposition(
        program,
        beside,
        radii,
        ...point,
      );
      const dist: number = Math.abs(reading.distance);
      if (start === "initial") trace?.projection?.(id, point, reading.distance);
      if (start && dist >= LANDED * unit) {
        if (bracket) {
          if ((reading.distance < 0) === (bracket.a < 0)) {
            bracket.one = point;
            bracket.a = reading.distance;
          } else {
            bracket.two = point;
            bracket.b = reading.distance;
          }
        } else if (signed !== 0 && (reading.distance < 0) !== (signed < 0))
          bracket = { one: last, a: signed, two: point, b: reading.distance, probes: 0 };
      }
      if (dist >= left) {
        if (step + 1 === STEPS) break;
        way = [way[0] / 2, way[1] / 2, way[2] / 2];
      } else {
        const slope: Vector = [0, 0, 0];
        for (const { weight, reading: { normal } } of reading.parts)
          for (let a: number = 0; a < 3; ++a) slope[a]! += weight * normal[a]!;
        const size: number = hypotBinary64(...slope) || 1;
        normal = [slope[0] / size, slope[1] / size, slope[2] / size];
        owner = beside[0]!.place;
        last = point;
        left = dist;
        signed = reading.distance;
        if (left < LANDED * unit || step + 1 === STEPS) break;
        const share: number = -reading.distance / size;
        way = [share * slope[0], share * slope[1], share * slope[2]];
      }
      if (bracket) {
        const { one, two, a, b } = bracket;
        const share: number = bracket.probes++ < 2
          ? Math.min(1 - RIM, Math.max(RIM, a / (a - b)))
          : 0.5;
        point = [
          one[0] + share * (two[0] - one[0]),
          one[1] + share * (two[1] - one[1]),
          one[2] + share * (two[2] - one[2]),
        ];
      } else point = hold([last[0] + way[0], last[1] + way[1], last[2] + way[2]]);
    }
    // The closest place that was read, with the normal there.
    const accept = (): void => {
      charts[2 * id] = owner.station;
      charts[2 * id + 1] = owner.turn;
      misses[id] = left;
      if (left < LANDED * unit) {
        feet[id] = owner;
        if (beside.length > 1) arounds[id] = beside.slice(1).map(({ place }) => place);
      }
    };
    return { point: last, normal, landed: left < LANDED * unit, accept };
  };
  const missed: number[] = [];
  for (let id: number = 0; id < count; ++id) {
    const foot = feet[id]!;
    const k: number = 4 * starts[id]!;
    const [length, round]: [number, number] = [
      shifts[2 * id]!,
      shifts[2 * id + 1]!,
    ];
    if (length || round)
      feet[id] =
        slides[owners[id]!]!.slide(places[k]!, places[k + 1]!, length, round / girths[id]!);
    const { at, normal: out } = feet[id]!;
    const height: number = raised[id]!;
    const from: Vector = [
      at[0] + height * out[0],
      at[1] + height * out[1],
      at[2] + height * out[2],
    ];
    const { point, normal, accept, landed } = land(id, from, "initial");
    if (!landed) missed.push(id);
    accept();
    trace?.land?.(
      id,
      foot.at,
      foot.normal,
      length,
      round,
      height,
      from,
      point,
      normal,
    );
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
  }
  reflect();
  for (const id of missed) {
    const at = landFromLoftEdges(id, graph, indices, positions, (i, from) => land(i, from, "edge"));
    if (!at) continue;
    positions.set(at.point, 3 * id);
    normals.set(at.normal, 3 * id);
    at.accept();
  }
  if (missed.length) reflect();
  // Beside a sharp rim, and at a tip of another form, vertices of one face come to lie in a line, and
  // between two rims that pass each other whole rows fold.
  const pressed: readonly number[] = openLoftFaces({
    indices,
    positions,
    normals,
    graph,
    count,
    thin,
    land,
    observe: trace?.open,
  });
  let vertex = -1;
  let distance = 0;
  for (let id = 0; id < count; ++id) {
    if (misses[id]! > distance || vertex === -1) {
      distance = misses[id]!;
      vertex = id;
    }
    const mirror = count + id;
    if (mirror >= total) continue;
    if (owners[id] !== owners[mirror]) {
      charts[2 * mirror] = charts[2 * id]!;
      charts[2 * mirror + 1] = charts[2 * id + 1]!;
      continue;
    }
    const stand = stands[owners[id]!]!;
    const cell: number = cellOnStand(
      stand,
      opposite[2 * id]!,
      opposite[2 * id + 1]!,
    );
    const j = 3 * mirror;
    const place = walkOnStand(
      stand,
      cell,
      positions[j]!,
      positions[j + 1]!,
      positions[j + 2]!,
    );
    charts[2 * mirror] = place.station;
    charts[2 * mirror + 1] = place.turn;
  }
  return { positions, normals, charts, residual: { distance, vertex }, pressed, lost };
}

/** Share of the finest cell within which a vertex lies on the skin. */
const LANDED: number = 0.01;

/** Keep the chord away from both ends by the same share as at the cut. */
const RIM: number = 0.05;

/** Most steps that bring a vertex onto the skin. A blend is steeper or flatter than a distance by a part only, so two or three do nearly everywhere. ESTIMATE for a narrow pit, where steps are halved. */
const STEPS: number = 12;

/** Most times that the crossings are looked for. ESTIMATE: the shift spreads far with each, so what stays lost after a few does not meet. */
const PASSES: number = 8;

/** Share of the finest cell by which the shifts change at most once the crossings stay. ESTIMATE: landing closes a far wider gap. */
const SETTLED: number = 0.1;

/** Way to a tip, in the cells of its part, within which a vertex stays. ESTIMATE: at least one ring of vertices lies there. */
const TIP: number = 1.5;
/** Rings of vertices beside those at a rim that are led by it, and the share of its pull that each ring has of the one before. ESTIMATES: the net between them and the rest then gives way evenly. */
const RINGS: number = 3;

const LED: number = 0.3;

type Vector = [number, number, number];

/** What a crossing asks of a vertex beside it, each number times the weight. */
interface IAsk {
  readonly id: number;
  readonly weight: number;
  /** Upper half of the matrix that takes the share of a shift which the crossing does not leave free. */
  readonly holds: readonly [along: number, both: number, round: number];
  /** Way along the part and round it, or null for none. */
  readonly shift: readonly [along: number, round: number] | null;
}

/** Shifts of the vertices, and the crossings that are not found from there. */
interface IShifted {
  readonly shifts: Float64Array;
  readonly left: readonly ILoftSkinNet.ICrossing[];
}

const inner = (
  [a, b, c]: Readonly<Vector>,
  [x, y, z]: Readonly<Vector>,
): number => a * x +
  b * y +
  c * z;
