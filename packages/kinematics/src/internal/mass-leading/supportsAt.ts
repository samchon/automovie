import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedContact,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { readMass } from "./readMass";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell how the contacts bear each common mass at one second, with the load that its movement has there.
 *
 * Where one phase follows another both are read, because one pose serves both. Only where the one has
 * all contacts of the other and more, these bear it alone: a body that sits down comes to its seat with a speed
 * that its soles need not hold, and one that rises leaves it so.
 *
 * A mass without a load of its own, as in the air, and one whose contacts cannot be told, as of one
 * without a friction, are left out. The movement of the mass reads the same contacts and tells it.
 */
export function supportsAt(
  timed: Pick<ITimed, "passes" | "staging" | "schedule">,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
): readonly ISupportAt[] {
  const now: readonly IMovement.IMass[] = masses.filter(
    ({ interval: { start, end } }) => start <= second && second <= end,
  );
  return activeSupports(timed, pieces, now, second);
}

/** Measure just the records selected at this instant, including both sides at a cut. */
export function activeSupports(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: IMovement["pieces"],
  now: readonly IMovement.IMass[],
  second: number,
): readonly ISupportAt[] {
  const { gravity, tolerance } = staging.staging;
  // At a handover only records with the same group can supersede one
  // another. Index by a shared body, retaining the original comparison
  // for groups with more than one body and for contact subsets.
  const groups = new Map<number, IMovement.IMass[]>();
  for (const record of now) {
    if (record.load === null || !record.bearing.length) continue;
    for (const body of record.bodies) {
      const own = groups.get(body);
      if (own) own.push(record);
      else groups.set(body, [record]);
    }
  }
  const readings = new Map<IMovement.IMass, {
    readonly side: AutoMovieCompilerSide;
    readonly bearing: readonly IAutoMovieResolvedContact[];
  }>();
  function placed(record: BorneMass) {
    const known = readings.get(record);
    if (known) return known;
    const { bodies, phase } = record;
    // A record may end inside its schedule phase at a truncated handover.
    // Read geometry, centre and wrench on the same side of that cut.
    const side: AutoMovieCompilerSide = second === record.interval.end &&
      record.interval.start < second ? "left" : "right";
    const contacts: ReturnType<typeof passes.readContacts> = passes.readContacts(
      { staging, schedule, pieces, bodies, phase, second, side, slips: false },
    );
    // Read the supports at their current places. A burden already acts on the group through
    // its applied force, so the contacts by which the group carries it cannot bear the group.
    const bearing: readonly IAutoMovieResolvedContact[] = contacts.value
      .filter(({ at, patches }: IMovingContact) =>
        !patches?.separatedAtAnchor && record.bearing.includes(at.relation))
      .map(({ at }) => at);
    const result = { side, bearing } as const;
    readings.set(record, result);
    return result;
  }
  return now.flatMap((record): readonly ISupportAt[] => {
    const { bodies, mass, load } = record;
    if (load === null || !record.bearing.length) return [];
    const same = bodies.length ? groups.get(bodies[0]!)! : now;
    // A seat that has not touched cannot supersede the incoming soles.
    // Only the actual intersection on the candidate side counts.
    if (same.some((one) => {
      if (one.load === null || one.bearing.length <= record.bearing.length ||
        one.bodies.length !== bodies.length || !bodies.every((body) => one.bodies.includes(body)) ||
        !record.bearing.every((relation) => one.bearing.includes(relation))) return false;
      const active = placed(one).bearing;
      return active.length > record.bearing.length &&
        record.bearing.every((relation) => active.some((contact) => contact.relation === relation));
    })) return [];
    const { side, bearing } = placed(record);
    if (bearing.length === 0) return [];
    const read = (curve: IAutoMovieStagedCurve): IAutoMovieVector3 => {
      const values: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        side,
        values,
      );
      return { x: values[0]!, y: values[1]!, z: values[2]! };
    };
    // What the contacts give together is asked of them again, so what else acts needs no name here.
    const centre = readMass(record, second, side);
    const support: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = passes.measureSupport(
      {
        mass,
        gravity,
        centre: { ...centre.value },
        acceleration: AutoMovieGeometryVector3.addScaled(
          gravity,
          read(load.force),
          1 / mass,
        ),
        turning: read(load.moment),
        force: NONE,
        moment: NONE,
        contacts: bearing,
        tolerance: tolerance.distance,
        loads: false,
      },
    );
    return support.success ? [{ record, support: support.value, centre }] : [];
  });
}

/** A common mass outside a flight, which names the relations that bear it. */
type BorneMass = Extract<IMovement.IMass, { readonly bearing: Int32Array }>;

/** A common mass and what bears it. */
interface ISupportAt {
  readonly record: IMovement.IMass;
  readonly support: AutoMovieKinematicsMassSupport.ISupport;
  readonly centre?: ReturnType<typeof readMass>;
}
