import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLean } from "./IMassLean";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import type { IMovingContact } from "./IMovingContact";
import { easeLoads } from "./easeLoads";
import { followMassLeads } from "./followMassLeads";
import { layMassTrack } from "./layMassTrack";
import { leanBase } from "./leanBase";
import { leanMass } from "./leanMass";
import { listCurveKnots } from "./listCurveKnots";
import { prepareMassCarry } from "./prepareMassCarry";
import { readMassLeads } from "./readMassLeads";
import { sortSeconds } from "./sortSeconds";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** A level way that nothing reads. */
const STILL: IMassPoint = { place: NONE, rate: NONE };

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
    centre: Vector,
  ) => readonly IMassBurden[],
): IMassLaid {
  const { stretches, base } = course;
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
  const flies = !base && stretches.some(({ law }) => law === "free");
  const carried = !independent && !flies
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
  let leans = base ? leanBase(course, base, world, burdens) : follow(preview);
  let level: IMassTrack = layTrack(null, leans);
  let height: IMassTrack = alone ?? layTrack(level, leans);
  let eased: IMassTrack = combine(level, height, leans);
  // Reach is measured over the leaned course. Where a chain shortened
  // the rise or shifted its lift velocity on a short unloading ramp,
  // use its actual lift to place the pressure once more (single pass).
  if (preview && !alone && leans.some(Boolean) &&
    stretches.some(({ source }) => source.reaches?.length)) {
    const rateLimit: number = 0.1 * Math.sqrt(world.tolerance * world.fall);
    const probes: readonly number[] = sortSeconds(
      [...height.seconds, ...preview.seconds, ...eased.seconds],
      world.near,
    );
    if (
      probes.some((second) => {
        const now = eased.read(second, "right");
        const before = preview.read(second, "right");
        return (
          Math.abs(now.place.y - before.place.y) > world.tolerance ||
          Math.abs(now.rate.y - before.rate.y) > rateLimit
        );
      })
    ) {
      const combinedCount: number = level.seconds.length + height.seconds.length +
        leans.reduce((sum, lean) => sum + (lean?.seconds.length ?? 0), 0);
      leans = follow({
        seconds: [...height.seconds, ...eased.seconds.slice(combinedCount)],
        read: eased.read,
      });
      level = layTrack(null, leans);
      height = layTrack(level, leans);
      eased = combine(level, height, leans);
    }
  }
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const isInside = (second: number): boolean => second > from + world.near &&
    second < to - world.near;
  const heldBy = (own: "seconds" | "stated"): readonly number[] =>
    stretches.flatMap(({ begin, end, holders, source: { contacts } }) => (contacts.length ? [] : holders)
      .flatMap((holder) => leaders[holder]?.[own] ?? []).filter((second) => begin < second && second < end));
  const stated: readonly number[] = sortSeconds([from, to, ...[
    ...stretches.map(({ end }) => end),
    ...course.wants.map(({ second }) => second),
    ...heldBy("stated"),
  ].filter(isInside)], world.near);
  // The curves were fitted to a movement that was solved, so their knots are calculated as well.
  const found: readonly number[] = [
    ...eased.seconds, ...heldBy("seconds"),
    ...(base ? listCurveKnots(base, from, to) : []),
    ...stretches.flatMap((
      { begin, end, source: { contacts, applied, inner, leads: led } },
      index,
    ) =>
      [
        inner,
        ...(led ?? []).map(({ way }) => way),
        ...contacts.flatMap(({ moves, patches }: IMovingContact) =>
          (patches?.motions ?? [moves]).flatMap((motion) => [motion?.place, motion?.attitude])),
        ...applied.flatMap(({ force, moment, at }) => [force, moment, at]),
      ]
        .flatMap((curve) => (curve ? listCurveKnots(curve, begin, end) : []))
        .filter((second) => begin < second && second < end)
        .concat(riseKnots[index]!),
    ),
  ];
  return {
    stated,
    seconds: sortSeconds([...stated, ...found.filter(isInside)], world.near),
    read: !base && stretches.some(({ holders, source }) => holders.length && !source.contacts.length)
      ? readStack
      : eased.read,
    ...(eased.landings && { landings: eased.landings }),
    ...(eased.releases && { releases: eased.releases }),
  };

  /** A holder contributes to both axes and may support several branches.
   * Evaluate the captured courses in dependency order once for this sample.
   * A clamped endpoint or the other side of a cut is a different sample. */
  function readStack(second: number, side: AutoMovieCompilerSide, bearer?: IMassTrack.Bearer): IMassPoint {
    if (bearer) return eased.read(second, side, bearer);
    const points = new Map<IMassTrack, IMassPoint>();
    const sample: IMassTrack.Bearer = (track, at, edge) => {
      if (!Object.is(at, second) || edge !== side) return track.read(at, edge);
      const known = points.get(track);
      if (known) return known;
      const value = track.read(at, edge, sample);
      points.set(track, value);
      return value;
    };
    return eased.read(second, side, sample);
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
    // When no reach depends on the level way, this height is final.
    // Its carried cubics can change the normal force even if both ends
    // have the same height and speed. They add no wishes or load nodes.
    const lift = alone && rise && carried.length
      ? { ...rise, seconds: [...rise.seconds, ...carried] }
      : rise;
    return leanMass(course, world, burdens, lift).map(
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

  function combine(level: IMassTrack, height: IMassTrack, leans: readonly (IMassLean | null)[]): IMassTrack {
    return ease(
      {
        seconds: [
          ...level.seconds,
          ...height.seconds,
          ...leans.flatMap((lean) => lean?.seconds ?? []),
        ],
        read: (second, side, bearer) => {
          const [a, b] = [level.read(second, side, bearer), height.read(second, side, bearer)];
          return { place: V.add(a.place, b.place), rate: V.add(a.rate, b.rate) };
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
  ): IMassTrack {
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
