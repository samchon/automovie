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
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { followMassLeads } from "./followMassLeads";
import { layMassTrack } from "./layMassTrack";
import { leanBase } from "./leanBase";
import { leanMass } from "./leanMass";
import { listCurveKnots } from "./listCurveKnots";
import { prepareMassCarry } from "./prepareMassCarry";
import { readMassLeads } from "./readMassLeads";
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
  const leads: readonly (readonly IMassLed[])[] = stretches.map((one) => (base ? [] : readMassLeads(one, world.frame)));
  const leans: readonly (IMassLean | null)[] = base
    ? leanBase(course, base, world, burdens)
    : leanMass(course, world, burdens, rises() ? layBoth(stretches.map(() => null))[1] : null).map((lean, index) => {
        const own: readonly IMassLed[] = leads[index]!;
        return lean && own.length > 0
          ? {
              ...lean,
              read: (second: number, side: AutoMovieCompilerSide) =>
                followMassLeads(own, lean.read(second, side), own.map(({ read }) => read(second, side)), null),
            }
          : lean;
      });
  const [level, height]: readonly [IMassTrack, IMassTrack] = layBoth(leans);
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const seconds: readonly number[] = [
    ...stretches.map(({ end }) => end),
    ...leans.flatMap((lean) => lean?.seconds ?? []),
    ...level.seconds,
    ...height.seconds,
    ...(base ? listCurveKnots(base) : []),
    ...stretches.flatMap(({ begin, end, holders, source: { contacts, applied, inner, rise, leads: led } }) =>
      [
        inner,
        rise,
        ...(led ?? []).map(({ way }) => way),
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

  /**
   * Whether the height may change otherwise than evenly over a contact on which the mass leans. Then it is laid
   * over a level way without a lean first, because that way counts for it only by the reach of the chains.
   */
  function rises(): boolean {
    const { start, end, repeats, wants } = course;
    return stretches.some(({ law, source: { contacts } }) => law === "borne" && contacts.length > 0) && (
      start.rate.y !== 0 || (end?.place ?? start.place).y !== start.place.y || Boolean(repeats?.shift.y) ||
      wants.some(({ along }) => along.some(({ direction }) => direction.y !== 0)) ||
      stretches.some(({ law, joins, pushes, source: { reaches, rise } }, index) =>
        law === "free" || leads[index]!.length > 0 || joins.length > 0 || pushes.length > 0 || Boolean(reaches?.length) || Boolean(rise))
    );
  }

  function layBoth(leans: readonly (IMassLean | null)[]): readonly [IMassTrack, IMassTrack] {
    const first: IMassTrack = layMassTrack(
      course,
      world,
      prepareMassCarry(course, world, null, leans, leaders, leads),
      null,
      leans,
      burdens,
      leads,
    );
    return [
      first,
      layMassTrack(
        course,
        world,
        prepareMassCarry(course, world, first, leans, leaders, leads),
        first,
        leans,
        burdens,
        leads,
      ),
    ];
  }
}
