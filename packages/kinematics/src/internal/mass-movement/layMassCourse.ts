import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLean } from "./IMassLean";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { LIFT_REFINEMENTS } from "./LIFT_REFINEMENTS";
import { changedLift } from "./changedLift";
import { easeLoads } from "./easeLoads";
import { followMassLeads } from "./followMassLeads";
import { joinSeconds } from "./joinSeconds";
import { layMassTrack } from "./layMassTrack";
import { leanBase } from "./leanBase";
import { leanMass } from "./leanMass";
import { listCurveKnots } from "./listCurveKnots";
import { listPressureCuts } from "./listPressureCuts";
import { listSwingSamples } from "./listSwingSamples";
import { placeStretchContacts } from "./placeStretchContacts";
import { prepareMassCarry } from "./prepareMassCarry";
import { readMassLeads } from "./readMassLeads";
import { sortSeconds } from "./sortSeconds";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A level way that nothing reads. */
const STILL: IMassPoint = { place: NONE, rate: NONE };

/**
 * Decide which angular knots are distinguishable before adding the
 * interior samples of their pressure fits. Those samples can be closer
 * than fine to both ends without making either end redundant.
 */
function angularBoundaries(
  stated: readonly number[],
  angular: readonly number[],
  { near, fine }: IMassWorld,
): readonly number[] {
  if (!angular.length) return [];
  const declared = new Set(stated);
  return joinSeconds(stated, angular, near, fine).filter((second) => !declared.has(second));
}

/**
 * Lay the whole way of a common mass: first its level way, and then the height over it.
 *
 * @param leaders The ways of the groups that were laid before, by their number.
 * @param burdens What other groups lay on this one, for a place of its centre.
 */
export function layMassCourse(
  course: IMassCourse,
  world: IMassWorld,
  leaders: readonly (IMassLaid | undefined)[],
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
  ) => readonly IMassBurden[],
): IMassLaid {
  const { stretches, base } = course;
  world.work?.debit("attempts");
  world.work?.debit("operations", stretches.length + course.wants.length);
  const leads: readonly (readonly IMassLed[])[] = stretches.map((one) => (base
    ? []
    : readMassLeads(one, world.frame)));
  // The joints' rise adds cubic boundaries between the reach keys.
  // Use them to measure lift in both the pressure preview and its final
  // course, without making every joint key a new pressure target.
  const riseKnots = stretches.map(({ begin, end, source: { rise } }) =>
    rise ? listCurveKnots(rise, begin, end).filter((second) => begin < second && second < end) : [],
  );
  const independent = isAlone();
  const pressure = stretches.map((stretch) => listPressureCuts(stretch, world.near));
  const turns = stretches.map(({ begin, end, source: { inner } }) =>
    inner ? listCurveKnots(inner, begin, end) : [],
  );
  const flies = !base && stretches.some(({ law }) => law === "free");
  const carried = base
    ? []
    : riseKnots.flatMap((knots, index) =>
        stretches[index]!.law === "borne" && !leads[index]!.some(({ upright }) => upright) ? knots : [],
      );
  const alone: IMassTrack | null = independent
    ? layTrack({ seconds: [], read: () => STILL }, [])
    : null;
  const preview = !base && rises()
    ? ease(alone ?? layTrack(layTrack(null, stretches.map(() => null)), []), [])
    : null;
  let leans = base ? leanBase(course, base, world, burdens, pressure) : follow(preview);
  let level: IMassTrack = layTrack(null, leans);
  let height: IMassTrack = alone ?? layTrack(level, leans);
  let eased = combine(level, height, leans);
  // Reach is measured over the leaned course. Where a chain shortened
  // the rise or shifted its lift velocity on a short unloading ramp,
  // use its actual lift to place the pressure until the two agree.
  if (preview && !alone && leans.some(Boolean) &&
    stretches.some(({ source }) => source.reaches?.length)) {
    const changed = (prior: IMassTrack): number | undefined => {
      const probes = sortSeconds(
        [...height.seconds, ...prior.seconds, ...eased.seconds, ...carried],
        0,
      );
      world.work?.debit("operations", probes.length);
      let index = 0;
      return changedLift(probes, prior, eased, world, (second, last) => {
        while (index + 1 < stretches.length && (last
          ? stretches[index]!.end < second
          : stretches[index]!.end <= second)) ++index;
        const stretch = stretches[index]!;
        if (!leans[index] || stretch.law !== "borne") return null;
        const contacts = placeStretchContacts(stretch, second, last ? "left" : "right");
        let sum = 0;
        let count = 0;
        for (const { corners } of contacts)
          for (const corner of corners) {
            sum += world.frame.enter(corner).y;
            ++count;
          }
        return count ? sum / count : null;
      });
    };
    let remaining = changed(preview);
    for (let pass = 0; remaining !== undefined && pass < LIFT_REFINEMENTS; ++pass) {
      world.work?.debit("attempts");
      const prior = eased;
      const combinedCount: number = level.seconds.length + height.seconds.length +
        leans.reduce((sum, lean) => sum + (lean?.seconds.length ?? 0), 0);
      leans = follow({
        seconds: [...height.seconds, ...eased.seconds.slice(combinedCount)],
        read: eased.read,
      });
      level = layTrack(null, leans);
      height = layTrack(level, leans);
      eased = combine(level, height, leans);
      remaining = changed(prior);
    }
    if (remaining !== undefined) world.unresolvedLift?.(remaining);
  }
  const from: number = stretches[0]!.begin;
  // Only the adopted pressure law can supply a recording failure.
  for (const lean of leans)
    if (lean?.unresolved !== undefined) world.unresolvedPressure?.(lean.unresolved);
  const to: number = stretches[stretches.length - 1]!.end;
  const isInside = (second: number): boolean => from < second && second < to;
  const heldBy = (own: "seconds" | "stated" | "required"): readonly number[] =>
    stretches.flatMap(({ begin, end, holders, source: { contacts } }) => (contacts.length ? [] : holders)
      .flatMap((holder) => leaders[holder]?.[own] ?? []).filter((second) => begin < second && second < end));
  const stated: readonly number[] = sortSeconds([from, to, ...[
    ...stretches.map(({ end }) => end),
    ...course.wants.map(({ second }) => second),
    // These keys belong to the declared contact law. A short force pulse
    // can be lost if it is treated as a removable interpolation sample.
    ...pressure.flatMap((cuts) => cuts?.stated ?? []),
    ...heldBy("stated"),
  ].filter(isInside)], 0);
  // The curves were fitted to a movement that was solved, so their knots are calculated as well.
  const angular = sortSeconds(turns.flat().filter(isInside), 0);
  const found: readonly number[] = [
    ...eased.seconds, ...heldBy("seconds"), ...angular,
    ...(base ? listCurveKnots(base, from, to) : []),
    ...stretches.flatMap((
      { begin, end, source: { leads: led } },
      index,
    ) =>
      [
        ...(led ?? []).map(({ way }) => way),
      ]
        .flatMap((curve) => (curve ? listCurveKnots(curve, begin, end) : []))
        .filter((second) => begin < second && second < end)
        .concat(pressure[index]?.found ?? [], riseKnots[index]!),
    ),
  ];
  // A pressure bend separates two different analytic laws. Keep their
  // subdivisions local to this record, distinct from authored group keys.
  const required = sortSeconds([
    ...angularBoundaries(stated, angular, world),
    ...(!base ? heldBy("required") : []),
    ...leans.flatMap((lean, index) => {
      if (!lean || stretches[index]!.law !== "borne") return [];
      if (!turns[index]!.length) return lean.seconds;
      // An angular key may be merged only when no independent pressure or rise cut needs it.
      const movable = new Set(turns[index]!);
      for (const second of pressure[index]?.active ?? []) movable.delete(second);
      for (const second of riseKnots[index]!) movable.delete(second);
      return lean.seconds.filter((second) => !movable.has(second));
    }),
    ...stretches.flatMap((stretch, index) => {
      if (stretch.law === "swings" && !base)
        return listSwingSamples(stretch, course.start.place.y, level, height, world);
      return stretch.source.applied.length ? pressure[index]?.found ?? [] : [];
    }),
  ].filter(isInside), 0);
  const fixed = required.length ? [...stated, ...required] : stated;
  const seconds = joinSeconds(fixed, found.filter(isInside), world.near, world.near);
  // A leaning flight edge has no holders. A transfer adds cuts only
  // on other stretches, separated from it by a stated boundary.
  const joined = eased.atCuts ? joinSeconds(fixed, seconds, world.near, world.fine) : null;
  const read = joined ? eased.atCuts!(joined) : eased.read;
  const unsettled = leans.find((lean) => lean?.unsettled !== undefined)?.unsettled;
  return {
    stated, seconds,
    ...(angular.length && { turns: angular }),
    ...(unsettled !== undefined && { unsettled }),
    ...(required.length && { required }),
    ...(joined && { joined }),
    read: !base && stretches.some(({ holders, source }) => holders.length && !source.contacts.length)
      ? readStack
      : read,
    ...(eased.landings && { landings: eased.landings }),
    ...(eased.releases && { releases: eased.releases }),
  };

  /** A holder contributes to both axes and may support several branches.
   * Evaluate the captured courses in dependency order once for this sample.
   * A clamped endpoint or the other side of a cut is a different sample. */
  function readStack(second: number, side: AutoMovieCompilerSide, bearer?: IMassTrack.Bearer): IMassPoint {
    if (bearer) return read(second, side, bearer);
    const points = new Map<IMassTrack, IMassPoint>();
    const sample: IMassTrack.Bearer = (track, at, edge) => {
      if (!Object.is(at, second) || edge !== side) return track.read(at, edge);
      const known = points.get(track);
      if (known) return known;
      const value = track.read(at, edge, sample);
      points.set(track, value);
      return value;
    };
    return read(second, side, sample);
  }

  /**
   * Whether the height may change otherwise than evenly over a contact on which the mass leans. Then it is laid
   * over a level way without a lean first, because that way counts for it only by the reach of the chains.
   */
  function rises(): boolean {
    const { start, end, wants } = course;
    return stretches.some(({ law, source: { contacts } }) => law === "borne" && contacts.length > 0) && (
      start.rate.y !== 0 || (end?.place ?? start.place).y !== start.place.y ||
      wants.some(({ along }) => along.some(({ direction }) => direction.y !== 0)) ||
      stretches.some((
        { law, joins, pushes, source: { reaches, rise } },
        index,
      ) =>
        law === "free" || leads[index]!.length > 0 || joins.length > 0 || pushes.length > 0 || Boolean(reaches?.length) || Boolean(rise))
    );
  }

  /** Whether nothing asks for a height by where the mass is on its level way. Then one laying of it serves the lean and the movement. */
  function isAlone(): boolean {
    return !base && leads.every((own) => own.length === 0) &&
      stretches.every(({ law, source: { reaches } }) => (law === "borne" || law === "free") && !reaches?.length) &&
      course.wants.every(({ along }) => along.every((
        { direction: { x, y, z } },
      ) => y === 0 || (x === 0 && z === 0)));
  }

  function follow(rise: IMassTrack | null): readonly (IMassLean | null)[] {
    // A reach changes the height relative to its carrier. The carrier's
    // own bends still separate cubics in both pressure fits.
    const lift = rise && carried.length
      ? { ...rise, seconds: [...rise.seconds, ...carried] }
      : rise;
    return leanMass(course, world, burdens, lift, pressure, leads, turns).map(
      (lean, index) => {
        const own: readonly IMassLed[] = leads[index]!;
        return lean && own.length > 0
          ? {
              ...lean,
              read: (second: number, side: AutoMovieCompilerSide) =>
                followMassLeads(
                  own,
                  lean.read(second, side),
                  own.map(({ read }) => read(second, side)),
                  null,
                ),
            }
          : lean;
      },
    );
  }

  function combine(level: IMassTrack, height: IMassTrack, leans: readonly (IMassLean | null)[]): ReturnType<typeof easeLoads> {
    return ease(
      {
        seconds: [
          ...level.seconds,
          ...height.seconds,
          ...leans.flatMap((lean) => lean?.seconds ?? []),
        ],
        read: (second, side, bearer) => {
          const [a, b] = [level.read(second, side, bearer), height.read(second, side, bearer)];
          return { place: AutoMovieGeometryVector3.add(a.place, b.place), rate: AutoMovieGeometryVector3.add(a.rate, b.rate) };
        },
      },
      leans.map((lean) => lean !== null),
      height.seconds,
    );
  }

  /** Let the load set in and run out beside each flight. A lean needs the height with it, because it follows the force that lifts the mass. */
  function ease(
    track: IMassTrack,
    leaned: readonly boolean[],
    verticalSeconds: readonly number[] = track.seconds,
  ): ReturnType<typeof easeLoads> {
    world.work?.debit("operations", stretches.length + track.seconds.length);
    return easeLoads(
      course, world, leads, track, leaned,
      flies && carried.length ? [...verticalSeconds, ...carried] : verticalSeconds,
    );
  }

  /** Lay the level way over its leans, or the height over a level way. */
  function layTrack(
    level: IMassTrack | null,
    leans: readonly (IMassLean | null)[],
  ): IMassTrack {
    return layMassTrack(
      course,
      world,
      prepareMassCarry(course, world, level, leans, leaders, leads),
      level,
      leans,
      burdens,
      leads,
    );
  }
}
