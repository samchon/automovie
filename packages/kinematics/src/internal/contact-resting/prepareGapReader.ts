import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSet,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { prepareSolids } from "../edge-passing/prepareSolids";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStrike } from "../strike-resolving/IStrike";

/**
 * Prepare to read how far two links of a movement are from each other.
 *
 * The answer of a reading is `null` where one body is not there or its solids have no distance. That
 * was told when the solids were prepared.
 */
export function prepareGapReader(
  timed: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
): Read {
  const { passes, staging } = timed;
  let prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared | undefined;
  /** Links of all bodies, and those before each one, so that one number names a pair under a statement. */
  let count: number = 0;
  const begins: readonly number[] = staging.bodies.map(
    ({ rig }): number => (count += rig.links.length) - rig.links.length,
  );
  const readers: Map<number, AutoMoviePhysicsClearance.Reader> = new Map<number, AutoMoviePhysicsClearance.Reader>();
  const formEvaluators: Map<
    number,
    {
      readonly channels: ReadonlyMap<string, number>;
      readonly evaluate: (readChannel: (id: string) => number) => readonly IAutoMovieRigSolid[];
    } | null
  > = new Map();
  // Flat LRU map keyed by `solidsA` -> `solidsB` with oldest-entry eviction so a hot set
  // of <= 64 active form pairs stays resident even under >64 alternating pairs.
  const dynamicReaders: Map<
    readonly IAutoMovieRigSolid[],
    Map<readonly IAutoMovieRigSolid[], AutoMoviePhysicsClearance.Reader>
  > = new Map();
  const dynamicOrder: {
    readonly a: readonly IAutoMovieRigSolid[];
    readonly b: readonly IAutoMovieRigSolid[];
  }[] = [];
  const MAX_DYNAMIC_READERS: number = 64;
  const places: Float64Array = new Float64Array(14);

  function evaluatorFor(part: IPart) {
    const slot: number = begins[part.body]! + part.link;
    if (formEvaluators.has(slot)) return formEvaluators.get(slot)!;
    const { rig } = staging.bodies[part.body]!;
    const linkId: string = rig.links[part.link]!.id;
    const declared = rig.rig.links.find((l) => l.id === linkId);
    if (!declared?.forms?.length) {
      formEvaluators.set(slot, null);
      return null;
    }
    const channels = new Map<string, number>();
    for (let c: number = 0; c < rig.coordinates.length; ++c) {
      const coord = rig.coordinates[c]!;
      if (coord.link < 0) channels.set(coord.of, c);
    }
    const entry = {
      channels,
      evaluate: AutoMovieGeometryModel.prepareRigFormEvaluator(
        declared.solids,
        declared.forms,
      ),
    };
    formEvaluators.set(slot, entry);
    return entry;
  }
  return (
    a: IPart,
    b: IPart,
    second: number,
    side: AutoMovieCompilerSide,
    statement?: number,
    solved?: IAutoMovieResolvedPose,
  ): AutoMoviePhysicsClearanceReading.IReading | null => {
    // Read and sweep only the chains of the queried links instead of whole rigs.
    const links: ReadonlyMap<number, readonly number[]> = a.body === b.body
      ? new Map([[a.body, [a.link, b.link]]])
      : new Map([
          [a.body, [a.link]],
          [b.body, [b.link]],
        ]);
    // While solving rates the new pose has not yet been written to the curves.
    const known = solved?.bodies.filter(({ body }) => links.has(body)) ?? [];
    let posed: readonly IAutoMovieResolvedPose.IBody[] = known;
    if (known.length < links.size) {
      const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
        passes,
        staging,
        pieces,
        links,
        second,
        side,
        bodies: known.length === 0
          ? links.keys()
          : [...links.keys()].filter((body) => body !== known[0]!.body),
      });
      if (!pose.success || pose.value.bodies.length + known.length < links.size)
        return null;
      posed =
        known.length === 0 ? pose.value.bodies : [...known, ...pose.value.bodies];
    }
    for (const one of posed) {
      const swept: ReturnType<typeof passes.sweepTree> = passes.sweepTree({
        rig: staging.bodies[one.body]!.rig,
        pose: one,
        want: { links: Int32Array.from(links.get(one.body)!) },
      });
      if (!swept.success) return null;
      const { frames }: AutoMovieKinematicsTreeSweep.ISweep = swept.value;
      if (one.body === a.body)
        places.set(frames.subarray(7 * a.link, 7 * a.link + 7), 0);
      if (one.body === b.body)
        places.set(frames.subarray(7 * b.link, 7 * b.link + 7), 7);
    }
    const evalA = evaluatorFor(a);
    const evalB = evaluatorFor(b);
    if (evalA !== null || evalB !== null) {
      const poseByBody = new Map(posed.map((one) => [one.body, one] as const));
      const solidsOf = (
        part: IPart,
        ev: typeof evalA,
      ): readonly IAutoMovieRigSolid[] => {
        if (ev === null) {
          const { rig } = staging.bodies[part.body]!;
          const linkId = rig.links[part.link]!.id;
          return rig.rig.links.find((l) => l.id === linkId)?.solids ?? [];
        }
        const values = poseByBody.get(part.body)?.values;
        return ev.evaluate((ch) => {
          const idx = ev.channels.get(ch);
          return idx !== undefined && values !== undefined
            ? values[idx]!
            : 0;
        });
      };
      const solidsA = solidsOf(a, evalA);
      const solidsB = solidsOf(b, evalB);
      let byB = dynamicReaders.get(solidsA);
      let dynRead = byB?.get(solidsB);
      if (dynRead !== undefined) {
        // Refresh recency for LRU retention without clearing unrelated hot pairs.
        const idx = dynamicOrder.findIndex(
          (one) => one.a === solidsA && one.b === solidsB,
        );
        if (idx >= 0 && idx < dynamicOrder.length - 1) {
          const [hit] = dynamicOrder.splice(idx, 1);
          dynamicOrder.push(hit!);
        }
      } else {
        if (dynamicOrder.length >= MAX_DYNAMIC_READERS) {
          const evicted = dynamicOrder.shift()!;
          const evMap = dynamicReaders.get(evicted.a);
          if (evMap !== undefined) {
            evMap.delete(evicted.b);
            if (evMap.size === 0) dynamicReaders.delete(evicted.a);
          }
          byB = dynamicReaders.get(solidsA);
        }
        if (byB === undefined) {
          byB = new Map();
          dynamicReaders.set(solidsA, byB);
        }
        const prep = AutoMoviePhysicsClearancePreparing.prepare({
          links: [
            { parent: -1, line: null, solids: solidsA },
            { parent: -1, line: null, solids: solidsB },
          ],
        });
        dynRead = AutoMoviePhysicsClearance.prepare({
          bodies: prep.value,
          pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
        });
        byB.set(solidsB, dynRead);
        dynamicOrder.push({ a: solidsA, b: solidsB });
      }
      return dynRead(places).value[0] ?? null;
    }
    const key: number = (((statement ??
      -1) +
      1) * count +
      begins[a.body]! +
      a.link) * count +
      begins[b.body]! +
      b.link;
    let read: AutoMoviePhysicsClearance.Reader | undefined = readers.get(key);
    if (read === undefined) {
      prepared ??= prepareSolids(timed).prepared;
      const { bodies, first }: AutoMovieKinematicsClearanceMeasuring.IPrepared = prepared;
      const sets: readonly IAutoMovieResolvedSet[] | undefined = statement === undefined
        ? undefined
        : staging.statements[statement]?.sets;
      const sides: readonly IPart[] = [a, b];
      const slots: number[] = sides.map(
        ({ body, link }: IPart): number => first[body]! + link,
      );
      // Carried bodies join a set as a whole. A named solid uses its rig-wide
      // number, whereas the prepared cores and trees are local to each link.
      function selected(
        set: IAutoMovieResolvedSet | undefined,
        { body, link }: IPart,
      ): readonly number[] | null {
        const part: IAutoMovieResolvedSet.IPart | undefined = set?.parts.find(
          (one: IAutoMovieResolvedSet.IPart): boolean => one.body === body,
        );
        if (!part || part.links.includes(link)) return null;
        const { rig }: IAutoMovieResolvedBody = staging.bodies[body]!;
        let offset: number = 0;
        for (const one of rig.rig.links) {
          if (one.id === rig.links[link]!.id) {
            const end: number = offset + one.solids.length;
            return Array.from(part.solids).filter((n: number): boolean => offset <= n && n < end).map(
              (n: number): number => n - offset,
            );
          }
          offset += one.solids.length;
        }
        return [];
      }
      const reversed: boolean | undefined = sets?.[1]?.parts.some((
        one: IAutoMovieResolvedSet.IPart,
      ): boolean => one.body === a.body) ||
        sets?.[0]?.parts.some((one: IAutoMovieResolvedSet.IPart): boolean => one.body === b.body);
      const only: (readonly number[] | null)[] = sides.map(
        (part: IPart, index: number): readonly number[] | null =>
          selected(sets?.[reversed ? 1 - index : index], part),
      );
      function row<T>(items: readonly T[], index: number): readonly T[] {
        return only[index]?.map((number: number): T => items[number]!) ?? items;
      }
      const balls: Float64Array = new Float64Array(8);
      for (const [index, slot] of slots.entries())
        balls.set(bodies.balls.subarray(4 * slot, 4 * slot + 4), 4 * index);
      read = AutoMoviePhysicsClearance.prepare({
        bodies: {
          links: slots.map((
            slot: number,
            index: number,
          ): AutoMoviePhysicsClearancePreparing.ILink => ({ parent: -1, line: null, solids: row(bodies.links[slot]!.solids, index) })),
          cores: slots.map((
            slot: number,
            index: number,
          ): AutoMoviePhysicsClearancePreparing.IPrepared["cores"][number] => row(bodies.cores[slot]!, index)),
          trees: slots.map((
            slot: number,
            index: number,
          ): AutoMoviePhysicsClearancePreparing.IPrepared["trees"][number] => row(bodies.trees[slot]!, index)),
          faults: slots.map((slot: number): string | null => bodies.faults[slot]!),
          balls,
        },
        pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      });
      readers.set(key, read);
    }
    return read(places).value[0] ?? null;
  };
}

/** A link of a body. */
type IPart = Pick<IStrike.IStruck, "body" | "link">;

/** Reads the distance of two links of different bodies at one second. */
type Read = (
  a: IPart,
  b: IPart,
  second: number,
  side: AutoMovieCompilerSide,
  statement?: number,
  solved?: IAutoMovieResolvedPose,
) => AutoMoviePhysicsClearanceReading.IReading | null;
