import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLean } from "./IMassLean";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { layMassTrack } from "./layMassTrack";
import { leanBase } from "./leanBase";
import { leanMass } from "./leanMass";
import { listCurveKnots } from "./listCurveKnots";
import { prepareMassCarry } from "./prepareMassCarry";
import { sortSeconds } from "./sortSeconds";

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
  burdens: (second: number, side: AutoMovieCompilerSide, centre: Vector) => readonly IMassBurden[],
): IMassLaid {
  const { stretches, base } = course;
  const leans: readonly (IMassLean | null)[] = base
    ? leanBase(course, base, world, burdens)
    : leanMass(course, world, burdens);
  const [level, height]: readonly [IMassTrack, IMassTrack] = layBoth();
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const seconds: readonly number[] = [
    ...stretches.map(({ end }) => end),
    ...leans.flatMap((lean) => lean?.seconds ?? []),
    ...level.seconds,
    ...height.seconds,
    ...(base ? listCurveKnots(base) : []),
    ...stretches.flatMap(({ begin, end, holders, source: { contacts, applied, inner, rise } }) =>
      [
        inner,
        rise,
        ...contacts.flatMap(({ moves }) => [moves?.place, moves?.attitude]),
        ...applied.map(({ force }) => force),
      ]
        .flatMap((curve) => (curve ? listCurveKnots(curve) : []))
        .concat(contacts.length ? [] : holders.flatMap((holder) => leaders[holder]?.seconds ?? []))
        .filter((second) => begin < second && second < end),
    ),
  ].filter((second) => second > from + world.near && second < to - world.near);
  return {
    seconds: sortSeconds([from, ...seconds, to], world.near),
    read: (second, side) => {
      const [a, b] = [level.read(second, side), height.read(second, side)];
      return { place: V.add(a.place, b.place), rate: V.add(a.rate, b.rate) };
    },
  };

  function layBoth(): readonly [IMassTrack, IMassTrack] {
    const first: IMassTrack = layMassTrack(
      course,
      world,
      prepareMassCarry(course, world, null, leans, leaders),
      null,
      leans,
      burdens,
    );
    return [
      first,
      layMassTrack(
        course,
        world,
        prepareMassCarry(course, world, first, leans, leaders),
        first,
        leans,
        burdens,
      ),
    ];
  }
}
