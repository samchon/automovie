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
  timed: ITimed,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
): readonly ISupportAt[] {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  const now: readonly IMovement.IMass[] = masses.filter(
    ({ interval: { start, end } }) => start <= second && second <= end,
  );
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
  return now.flatMap((record): readonly ISupportAt[] => {
    const { bodies, phase, mass, load } = record;
    if (load === null || !record.bearing.length) return [];
    const same = bodies.length ? groups.get(bodies[0]!)! : now;
    // Where contacts only come or only go, those on the side that has them all bear the pose.
    if (same.some((one) => one.load !== null && one.bearing.length > record.bearing.length &&
      one.bodies.length === bodies.length && bodies.every((body) => one.bodies.includes(body)) &&
        record.bearing.every((relation) => one.bearing.includes(relation)))) return [];
    const contacts: ReturnType<typeof passes.readContacts> = passes.readContacts(
      { staging, schedule, pieces, bodies, phase, second, slips: false },
    );
    // Read the supports at their current places. A burden already acts on the group through
    // its applied force, so the contacts by which the group carries it cannot bear the group.
    const bearing: readonly IAutoMovieResolvedContact[] = contacts.value
      .filter(({ at }) => record.bearing.includes(at.relation))
      .map(({ at }) => at);
    if (bearing.length === 0) return [];
    const side: AutoMovieCompilerSide = second < record.interval.end
      ? "right"
      : "left";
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
    const support: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = passes.measureSupport(
      {
        mass,
        gravity,
        centre: readMass(record, second, side).value,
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
    return support.success ? [{ record, support: support.value }] : [];
  });
}

/** A common mass and what bears it. */
interface ISupportAt {
  readonly record: IMovement.IMass;
  readonly support: AutoMovieKinematicsMassSupport.ISupport;
}
