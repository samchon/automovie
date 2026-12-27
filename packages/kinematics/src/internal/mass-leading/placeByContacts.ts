import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { frameMotion } from "../frame-moving/frameMotion";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { findLed } from "./findLed";
import { isWeighed } from "./isWeighed";
import { massOver } from "./massOver";
import { prepareMassReaders } from "./prepareMassReaders";
import { supportAnchor } from "./supportAnchor";

/** Where a contact wants a common mass. */
interface IPlaced {
  /** When the contact begins or ends. */
  readonly second: number;

  /** Number of the relation. */
  readonly relation: number;

  /** Place of the centre with which the contact is met, metres. */
  readonly centre: IAutoMovieVector3;

  /** Unit directions in the world along which the contact leaves the place free. */
  readonly open: readonly IAutoMovieVector3[];
}

/**
 * Tell where a common mass has to be for the contacts with other moving bodies that no joint can meet.
 *
 * The chests of two bodies that jump at each other meet only where their masses bring them. A pose
 * alone would keep the masses where they were and lean both bodies into the contact.
 *
 * Where masses lead both sides in one step, each goes as far as leaves their common centre at its place, as
 * two bodies do that only push each other. Otherwise the way of the other side is given and this one goes all
 * of it. A contact that bears the group has a way of its own (`leadsOfContacts`).
 *
 * @param pieces The movement from which the present places are read.
 */
export function placeByContacts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: Pick<IMassGroup, "body" | "phases">,
): IAutoMovieStagingResult<readonly IPlaced[]> {
  const { staging, schedule } = timed;
  const { start: begin } = phases[0]!.interval;
  const { end: last } = phases.at(-1)!.interval;
  const placed: IPlaced[] = [];
  let led: ReturnType<typeof findLed> | undefined;
  let massOf: ReturnType<typeof prepareMassReaders> | undefined;
  for (const [relation, { statement }] of staging.statements.entries()) {
    if (statement.type !== "relation" || statement.meet !== "frames" || !placesRootAlone(timed, body, relation)) continue;
    const { start, end } = statementInterval(staging, schedule.seconds, relation);
    const seconds: readonly number[] = [...new Set([start, end])].filter((second) => begin < second && second <= last);
    if (seconds.length === 0) continue;
    // A contact of one moment lies in the phase that ends there.
    const phase: IMassGroup.IPhase | undefined = phases.find(({ interval }) =>
      Math.max(start, interval.start) < Math.min(end, interval.end) || (start === end && start <= interval.end));
    if (phase === undefined || phase.contacts.some(({ at }) => at.relation === relation)) continue;
    const support: ReturnType<typeof supportAnchor> = supportAnchor(timed, pieces, body, relation, begin);
    if (!support.success) return support;
    if (support.value === null) continue;
    const { own, anchor, frames, read } = support.value;
    const others: readonly number[] = ownersOfFrame(anchor).filter((one) => !staging.bodies[one]!.fixed);
    if (others.length === 0 || others.some((one) => phase.bodies.includes(one) || !isWeighed(staging.bodies[one]!.rig))) continue;
    massOf ??= prepareMassReaders(timed, pieces);
    for (const second of seconds) {
      const side: AutoMovieCompilerSide = second === schedule.seconds[0] ? "right" : "left";
      const at: ReturnType<typeof frameMotion> = frameMotion(timed, pieces, [own, ...frames], second, side);
      if (!at.success) return at;
      const [site, ...rest] = at.value;
      const { position, open } = read(rest);
      const mass: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, phase.bodies, massOf)(second, side);
      if (!mass.success) return mass;
      let share: number = 1;
      led ??= findLed(timed);
      if (others.length === 1 && placesRootAlone(timed, others[0]!, relation) && isMovedWith(others[0]!, second, led)) {
        const [one, other] = [body, others[0]!].map((each) => massOver(timed, pieces, [each], massOf!)(second, side));
        if (!one!.success) return one!;
        if (!other!.success) return other!;
        share = other!.value.mass / (one!.value.mass + other!.value.mass);
      }
      placed.push({
        second, relation, open,
        centre: V.addScaled(mass.value.centre, V.subtract(position, site!.at.position), share),
      });
    }
  }
  return { success: true, value: placed };

  /** Whether the mass of another body leads it at a second, in the step that moves this one then. */
  function isMovedWith(other: number, second: number, times: NonNullable<typeof led>): boolean {
    const { seconds } = schedule;
    return times.some((one) => one.body === other && one.interval.start < second && second <= one.interval.end) &&
      timed.steps.some(({ stretches }) =>
        [body, other].every((each) =>
          stretches.some((one) => one.body === each && seconds[one.from]! <= second && second <= seconds[one.to]!),
        ),
      );
  }
}
