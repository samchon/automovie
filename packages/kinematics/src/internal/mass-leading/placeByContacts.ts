import { AutoMovieGeometryVector3 } from "@automovie/geometry";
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
 * @param shared The current group's readers for its held sites and the masses on this movement.
 */
export function placeByContacts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: Pick<IMassGroup, "body" | "phases">,
  groups: readonly IMassGroup[] = [],
  shared?: {
    readonly anchorOf: (relation: number) => ReturnType<typeof supportAnchor>;
    readonly massOf: ReturnType<typeof prepareMassReaders>;
  },
): IAutoMovieStagingResult<readonly IPlaced[]> {
  const { passes, staging, schedule } = timed;
  const { start: begin } = phases[0]!.interval;
  const { end: last } = phases.at(-1)!.interval;
  const placed: IPlaced[] = [];
  let led: ReturnType<typeof findLed> | undefined;
  let massOf = shared?.massOf;
  for (const [relation, { statement }] of staging.statements.entries()) {
    if (
      statement.type !== "relation" ||
      statement.meet !== "frames" ||
      !placesRootAlone(timed, body, relation)
    )
      continue;
    const { start, end } = statementInterval(
      staging,
      schedule.seconds,
      relation,
    );
    const seconds: readonly number[] = [...new Set([start, end])].filter(
      (second) => begin < second && second <= last,
    );
    if (seconds.length === 0) continue;
    const support = shared
      ? shared.anchorOf(relation)
      : supportAnchor(timed, pieces, body, relation, begin);
    if (!support.success) return support;
    if (support.value === null) continue;
    const { own, anchor, frames, read } = support.value;
    const others: readonly number[] = ownersOfFrame(anchor).filter(
      (one) => !staging.bodies[one]!.fixed,
    );
    if (
      others.length === 0 ||
      others.some((one) => {
        const { rig } = staging.bodies[one]!;
        return !isWeighed(rig, passes.weighRig?.(rig).masses);
      })
    )
      continue;
    massOf ??= prepareMassReaders(timed, pieces);
    for (const second of seconds) {
      // The start belongs to the opening phase. The end and an instantaneous
      // encounter use the closing phase, including its carried bodies.
      const side: AutoMovieCompilerSide = second === start && start < end
        ? "right"
        : "left";
      const contains = (
        { interval }: Pick<IMassGroup.IPhase, "interval">,
      ): boolean => side === "right"
        ? interval.start <= second && second < interval.end
        : interval.start < second && second <= interval.end;
      const phase = phases.find(contains);
      if (!phase || phase.contacts.some(({ at }) => at.relation === relation) ||
          others.some((one) => phase.bodies.includes(one))) continue;
      const at: ReturnType<typeof frameMotion> = frameMotion(
        timed,
        pieces,
        [own, ...frames],
        second,
        side,
      );
      if (!at.success) return at;
      const [site, ...rest] = at.value;
      const { position, open } = read(rest);
      const mass: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, phase.bodies, massOf)(
        second,
        side,
      );
      if (!mass.success) return mass;
      let share: number = 1;
      led ??= findLed(timed);
      if (
        others.length === 1 &&
        placesRootAlone(timed, others[0]!, relation) &&
        isMovedWith(others[0]!, second, side, led)
      ) {
        const companion = groups.find(
          (one) => one.isLed && one.body === others[0] && one.phases.some(contains),
        );
        const peers = companion?.phases.find(contains)?.bodies ?? others;
        const other = massOver(timed, pieces, peers, massOf)(second, side);
        if (!other.success) return other;
        share = other.value.mass / (mass.value.mass + other.value.mass);
      }
      placed.push({
        second,
        relation,
        open,
        centre: AutoMovieGeometryVector3.addScaled(
          mass.value.centre,
          AutoMovieGeometryVector3.subtract(position, site!.at.position),
          share,
        ),
      });
    }
  }
  return { success: true, value: placed };

  /** Whether the mass of another body leads it at a second, in the step that moves this one then. */
  function isMovedWith(
    other: number,
    second: number,
    side: AutoMovieCompilerSide,
    times: NonNullable<typeof led>,
  ): boolean {
    const { seconds } = schedule;
    const holds = (start: number, end: number): boolean =>
      side === "right"
        ? start <= second && second < end
        : start < second && second <= end;
    return times.some((one) => one.body === other && holds(one.interval.start, one.interval.end)) &&
      timed.steps.some(({ stretches }) =>
        [body, other].every((each) =>
          stretches.some((one) => one.body === each && holds(seconds[one.from]!, seconds[one.to]!)),
        ),
      );
  }
}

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
