import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { fitTurning } from "../curve-writing/fitTurning";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { bendsOf } from "../frame-owners/bendsOf";
import type { IStop } from "../joint-keeping/IStop";
import { stopsOfLocks } from "../joint-keeping/stopsOfLocks";
import type { ITimed } from "../leg-solving/ITimed";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { IOutside } from "../outside-influence/IOutside";
import { forcesDuring } from "../outside-influence/forcesDuring";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { pushesOfStop } from "../strike-resolving/pushesOfStop";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { forceOfBurden } from "./forceOfBurden";
import { joinsBetween } from "./joinsBetween";
import { leadsOfContacts } from "./leadsOfContacts";
import { massOver } from "./massOver";
import { prepareMassInputs } from "./prepareMassInputs";
import { prepareMassReaders } from "./prepareMassReaders";
import { reachMass } from "./reachMass";
import { riseMass } from "./riseMass";
import { rollingPass } from "./rollingPass";

/**
 * Write everything that acts on the common mass of a group in one of its phases.
 *
 * The turning of the parts is that of the movement so far, and only its rate enters the
 * balance. So nobody shifts a load for it later.
 *
 * Where a lock stops a coordinate at once, what bears the bodies takes up their momentum with a
 * push. A root that the mass itself leads needs none, because it takes that momentum over.
 *
 * @param pieces The movement with the first ways, or the corrected one when it is asked again.
 * @param index Number of the phase in the group.
 * @param outside What influences and loose things do to the bodies.
 * @param isHeld Whether another group may hold this one, so that it can pass on a moment without a contact.
 */
export function weighPhase(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  group: IMassGroup,
  index: number,
  outside: IOutside = EMPTY_OUTSIDE,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
  isHeld: boolean = false,
  inputs: ReturnType<typeof prepareMassInputs> = prepareMassInputs(timed, pieces),
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IPhase> {
  const { staging } = timed;
  const { gravity, tolerance } = staging.staging;
  const own: IMassGroup.IPhase = group.phases[index]!;
  const { phase, interval, bodies, contacts, burdens } = own;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const up: IAutoMovieVector3 = fall === 0
    ? { x: 0, y: 1, z: 0 }
    : AutoMovieGeometryVector3.scale(gravity, -1 / fall);
  const read = massOver(timed, pieces, bodies, massOf);
  const secondsOf = (
    ones: readonly number[],
    led: number | null = null,
  ): readonly number[] => secondsWithin(
    interval,
    bendsOf(staging, inputs.byBody(), ones, led, interval),
  );

  const first: IAutoMovieStagingResult<IMassState> = read(
    interval.start,
    "right",
  );
  if (!first.success) return first;
  let changed = false;
  const readOne: typeof read = (second, side) => {
    const state = read(second, side);
    if (!changed && state.success && state.value.mass !== first.value.mass) {
      changed = true;
      timed.passes.tell(stagingFinding({
        kind: "undecided", segments: ["bodies", group.body], value: second,
        expected: "One mass for a phase of the moving group",
        reason: `Phase ${phase} changes from ${first.value.mass} to ${state.value.mass} kg. Its scalar mass can represent only the initial value.`,
        fix: "Separate changes of the carried mass at phase boundaries.",
      }));
    }
    return state;
  };
  const seconds: readonly number[] = secondsOf(bodies, group.isLed ? group.body : null);
  let inner: IAutoMovieStagedCurve | null = null;
  if (contacts.length > 0 || isHeld) {
    const turning: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitTurning(
      seconds,
      readOne,
      fall,
      tolerance.distance,
      timed.passes.tell,
      tolerance.time,
    );
    if (!turning.success) return turning;
    inner = turning.value;
  } else {
    // Nothing takes up a moment in free flight, so its turning is not fitted.
    // The mass alone still has to be the same throughout.
    for (let piece: number = 1; piece < seconds.length; ++piece) {
      const [start, end]: readonly [number, number] = [seconds[piece - 1]!, seconds[piece]!];
      for (const [second, side] of [[start, "right"], [start + (end - start) / 2, "right"], [end, "left"]] as const) {
        const state: ReturnType<typeof read> = readOne(second, side);
        if (!state.success) return state;
      }
    }
  }
  const applied: AutoMovieKinematicsMassMovement.IApplied[] = [];
  for (const burden of burdens) {
    const readBurden: (
      second: number,
      side: AutoMovieCompilerSide,
    ) => IAutoMovieStagingResult<IMassState> = massOver(
      timed,
      pieces,
      burden.bodies,
      massOf,
    );
    const force: IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IApplied> = forceOfBurden(
      {
        relation: burden.relation,
        seconds: secondsOf(burden.bodies),
        read: readBurden,
        contacts,
        gravity,
        fall,
        tolerance: tolerance.distance,
        shortest: tolerance.time,
        tell: timed.passes.tell,
      },
    );
    if (!force.success) return force;
    applied.push(force.value);
  }
  // What pushes a burden comes to what bears it, because its way is given.
  const all: readonly number[] = [
    ...bodies,
    ...burdens.flatMap((burden) => burden.bodies),
  ];
  applied.push(...forcesDuring(outside, all, interval));
  const rolling = group.isLed && timed.rolling.layers.length > 0 && !isHeld
    ? rollingPass(timed, pieces, own, massOf, applied)
    : null;
  // Rolling transfers the point of contact. The frame of the supporting
  // surface is not a fixed joint that the rolling centre has to reach.
  const reaches: ReturnType<typeof reachMass> = rolling ? { success: true, value: [] } : reachMass(
    timed,
    pieces,
    group,
    own,
    up,
    massOf,
    inputs,
  );
  if (!reaches.success) return reaches;
  const rise: ReturnType<typeof riseMass> | null = group.isLed
    ? riseMass(timed, pieces, group, own, massOf, inputs)
    : null;
  if (rise && !rise.success) return rise;
  const leads: ReturnType<typeof leadsOfContacts> = group.isLed
    ? leadsOfContacts(timed, pieces, group, own, massOf, inputs)
    : { success: true, value: [] };
  if (!leads.success) return leads;
  const joins: ReturnType<typeof joinsBetween> =
    index === 0
      ? { success: true, value: [] }
      : joinsBetween(timed, pieces, group.phases[index - 1]!, own, massOf);
  if (!joins.success) return joins;
  // The state at the begin of a group is that behind a stop.
  const stops: IAutoMovieStagingResult<readonly IStop[]> =
    index === 0 || group.isLed
      ? { success: true, value: [] }
      : stopsOfLocks(
          timed,
          pieces,
          inputs.locksAt(interval.start).filter((one) => bodies.includes(one.body)),
        );
  if (!stops.success) return stops;
  const pushes: readonly AutoMovieKinematicsMassMovement.IPush[] = [
    ...stops.value.flatMap(pushesOfStop),
    ...outside.influences.pushes.filter(({ body, second }) => second === interval.start && all.includes(body)).map((
      { statement, impulse, at },
    ) => ({ statement, impulse, at })),
  ];
  return {
    success: true,
    value: {
      phase,
      interval,
      mass: first.value.mass,
      contacts: rolling ? [{ ...contacts[0]!, passes: rolling }] : contacts,
      applied,
      inner,
      ...(rise ? { rise: rise.value } : {}),
      ...(reaches.value.length === 0 ? {} : { reaches: reaches.value }),
      ...(leads.value.length === 0 ? {} : { leads: leads.value }),
      ...(joins.value.length === 0 ? {} : { joins: joins.value }),
      ...(pushes.length === 0 ? {} : { pushes }),
    },
  };
}
