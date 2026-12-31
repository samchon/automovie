import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { bodiesOfStep } from "../frame-owners/bodiesOfStep";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import type { IMassAsked } from "../mass-leading/IMassAsked";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import { askLed } from "../mass-leading/askLed";
import { findMassGroups } from "../mass-leading/findMassGroups";
import { findOpenRoots } from "../mass-leading/findOpenRoots";
import { isRootSettled } from "../mass-leading/isRootSettled";
import { moveMasses } from "../mass-leading/moveMasses";
import { placeMasses } from "../mass-leading/placeMasses";
import { prepareCentreRank } from "../mass-leading/prepareCentreRank";
import { supportAtRest } from "../mass-leading/supportAtRest";
import { supportFlights } from "../mass-leading/supportFlights";
import { supportsAt } from "../mass-leading/supportsAt";
import { measureOutside } from "../outside-influence/measureOutside";

/**
 * Tell the poses of some targets what bears the bodies to whose root nothing gives a place.
 *
 * While the same contacts bear a group before and behind the second, the pose comes first. It hears
 * the borders of a mass at rest, and the centre that it finds is a wish of the mass later.
 *
 * In flight the mass follows its arc even at a target for a joint. Where the contacts
 * change, those borders would forbid every step that is not slow, because
 * the mass need not stand over one of them then. So the mass is moved first, over all phases of the
 * step. The pose hears its place, and the borders of the load that is really there on both sides. Where goals state
 * the place of the root at every such second no mass is moved, and the finished movement tells whether it is borne.
 *
 * Where the contacts at such a second do not bear the moved mass, its pose hears no place of it and starts from the
 * first way.
 *
 * Nothing is told here. The rounds move the same masses again and tell what is wrong with them.
 *
 * @param movement The first way of the step.
 * @param seconds Those of the targets.
 * @param onMoved Gives the preview, the bodies that it places at each second and those whose free motion ends at each catch. Not called when it places none.
 * @returns The places for each second.
 */
export function weighTargets(
  timed: ITimed,
  movement: IMovement,
  step: number,
  seconds: readonly number[],
  onMoved?: (
    changed: ReadonlyMap<number, readonly number[]>,
    pieces: readonly IAutoMovieResolvedPieces[],
    arrivals: ReadonlyMap<number, readonly number[]>,
  ) => void,
): IAutoMovieStagingResult<ReadonlyMap<number, readonly IPlace[]>> {
  const { staging, schedule } = timed;
  const places: Map<number, readonly IPlace[]> = new Map();
  // A way that goals settle asks for no mass, but its poses must not tip over either.
  const open: ReturnType<typeof findOpenRoots> = findOpenRoots(timed);
  const asked: readonly IMassAsked[] = askLed(timed, step, open);
  if (asked.length === 0) return { success: true, value: places };
  /** Whether goals state where a root is during a phase, so that no mass has to be moved for its pose. */
  const isStated = (body: number, { interval: { start, end } }: IMassGroup.IPhase): boolean => open.some((one) =>
    one.body === body && one.interval.start <= start && end <= one.interval.end &&
    isRootSettled(timed, body, one.interval),
  );
  const { timed: silent } = holdFindings(timed);
  // The rounds measure along the way that the targets give, so this one serves only here.
  const outside: IMovement["outside"] = measureOutside(
    silent,
    movement,
    bodiesOfStep(timed, step),
    movement.outside,
  );
  const found: ReturnType<typeof findMassGroups> = findMassGroups(
    silent,
    movement.pieces,
    step,
    asked,
    outside,
  );
  if (!found.success) return found;
  const { groups, holds } = found.value;

  /** What bears or loads a group during one of its phases, as one text. */
  const bondsOf = (
    index: number,
    { bodies, contacts, burdens, interval }: IMassGroup.IPhase,
  ): string => {
    const middle: number = (interval.start + interval.end) / 2;
    const relations: ReadonlySet<number> = new Set([
      ...contacts.map(({ at }) => at.relation),
      ...burdens.map(({ relation }) => relation),
      ...holds
        .filter(({ a, b, interval: { start, end } }) => (a === index || b === index) && start < middle && middle < end)
        .map(({ relation }) => relation),
    ]);
    return `${bodies.join(",")}/${[...relations].sort((a, b) => a - b).join(",")}`;
  };
  const isHeld = (index: number, second: number): boolean =>
    holds.some(
      ({ a, b, interval: { start, end } }) => (a === index || b === index) && start <= second && second <= end,
    );

  const changed: Map<number, readonly number[]> = new Map();
  const flights = groups.map((group) =>
    group.isLed ? supportFlights(timed, group) : [],
  );
  for (const second of seconds) {
    const own: IPlace[] = [];
    for (const [index, { body, isLed, phases }] of groups.entries()) {
      if (!isLed) continue;
      const before: IMassGroup.IPhase | undefined = phases.find(
        ({ interval: { start, end } }) => start < second && second <= end,
      );
      const behind: IMassGroup.IPhase | undefined = phases.find(
        ({ interval: { start, end } }) => start <= second && second < end,
      );
      const phase: IMassGroup.IPhase | undefined = before ?? behind;
      if (phase === undefined) continue;
      const { from, to, start } = staging.bodies[body]!;
      // Where the group ends within the life of its body, something else takes the root over.
      const isSame: boolean =
        before === undefined || behind === undefined
          ? second === schedule.seconds[before === undefined ? from : to]
          : before === behind || bondsOf(index, before) === bondsOf(index, behind);
      if (!isSame || flights[index]!.some(({ before, after }) =>
        before.interval.end < second && second < after.interval.start,
      )) {
        // The place of its root is stated there, and neither side has to bear it at rest.
        if (isStated(body, phase)) continue;
        changed.set(second, [...(changed.get(second) ?? []), body]);
        continue;
      }
      // Nobody knows yet what another group that is moved with it gives or takes.
      if (isHeld(index, second)) continue;
      const support: ReturnType<typeof supportAtRest> = supportAtRest(
        silent,
        movement.pieces,
        phase,
        second,
      );
      if (!support.success) return support;
      if (support.value === null) continue;
      // A stated start can already be accelerating towards a release. Forcing
      // its mass over the contacts at rest would also move every held frame
      // taken there. Use the same load and centre as the flight preview.
      if (
        before === undefined &&
        start !== null &&
        flights[index]!.length > 0 &&
        support.value.reserve < -staging.staging.tolerance.distance
      )
        changed.set(second, [...(changed.get(second) ?? []), body]);
      else own.push(support.value.place);
    }
    places.set(second, own);
  }
  if (changed.size === 0) return { success: true, value: places };

  const moved: ReturnType<typeof moveMasses> = moveMasses(
    silent,
    { ...movement, outside },
    movement.pieces,
    step,
    [],
    [],
    "/before",
    undefined,
    { pieces: movement.pieces, outside, asked, groups, holds },
  );
  if (!moved.success) return moved;
  const { movement: preview } = moved.value;
  const rank = prepareCentreRank(silent);
  // Every group gets a movement, also where its contacts do not bear it. At a second where a body
  // would fall in the preview, its pose hears no place of it because that pose is what brings the
  // contacts under it; other seconds of the same body that are borne keep their previewed places.
  for (const [second, bodies] of changed) {
    const readings = supportsAt(silent, preview, second);
    const fallen: ReadonlySet<number> = new Set(
      readings.flatMap(({ record, support }) =>
        support.reserve >= -staging.staging.tolerance.distance
          ? []
          : groups.flatMap(({ body }, index) =>
              bodies.includes(body) && record.bodies.includes(body) && !isHeld(index, second)
                ? [body]
                : [],
            )),
    );
    // A stated start is given. It hears its load as it really moves, because no pose can bring contacts under it then.
    const borne: readonly number[] = bodies.filter((body) => {
      const { from, start } = staging.bodies[body]!;
      return !fallen.has(body) || (start !== null && second === schedule.seconds[from]);
    });
    if (borne.length === 0) {
      changed.delete(second);
      continue;
    }
    changed.set(second, borne);
    // Finish both sides of this transfer together. The observer receives the
    // completed preview and no later placement depends on that map.
    const there = placeMasses(silent, preview, second, true, rank, readings);
    if (!there.success) return there;
    places.set(second, [
      ...places.get(second)!,
      ...there.value.filter((place) => borne.some((body) => place.bodies.includes(body))),
    ]);
  }
  if (changed.size === 0) return { success: true, value: places };
  if (onMoved) {
    const arrivals: Map<number, number[]> = new Map();
    for (const [index, own] of flights.entries())
      for (const { after } of own) {
        const second: number = after.interval.start;
        arrivals.set(second, [
          ...(arrivals.get(second) ?? []),
          groups[index]!.body,
        ]);
      }
    onMoved(changed, preview.pieces, arrivals);
  }
  return { success: true, value: places };
}

type IPlace = AutoMovieKinematicsPoseSolve.IMassPlace;
