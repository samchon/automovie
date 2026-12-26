import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieResolvedContact,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { findLed } from "./findLed";
import { readMass } from "./readMass";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell a solve at one second where each common mass has to be.
 *
 * The borders within which the contacts bear it count as support does. A root that goes as its
 * mass does has taken the way of the mass already. The joints then hear the borders alone: asked
 * for the place too, they would bend to the ends of their ranges for what the root could give
 * by itself. Where something else leads the root, only the joints can bring the mass to its way.
 * Its place then counts after every wish, so a wish may use all of the ground that bears the
 * body, and a joint that nothing asks for keeps the mass on its way.
 *
 * Where one phase follows another both are read, because one pose serves both.
 *
 * A mass that leans on another group is borne by that hold too, so it may be outside of what its
 * own contacts bear. Their borders are left out there.
 *
 * @param isRootOpen Whether the solve still finds the roots that their mass carries. Then it is told
 *   their places too, because no root has taken the way of its mass yet.
 */
export function placeMasses(
  timed: ITimed,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
  isRootOpen: boolean = false,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsPoseSolve.IMassPlace[]> {
  const now: readonly IMovement.IMass[] = masses.filter(
    ({ interval: { start, end } }) => start <= second && second <= end,
  );
  if (now.length === 0) return { success: true, value: [] };

  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  const balance: AutoMovieStagingRank = AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" });
  const weakest: AutoMovieStagingRank = 1 +
    Math.max(balance, ...staging.statements.map((
    { rank },
  ) => rank ?? 0));
  const led: readonly IMovement.ILed[] | null = isRootOpen ? null : findLed(timed);
  const placed: AutoMovieKinematicsPoseSolve.IMassPlace[] = [];
  for (const record of now) {
    const { bodies, phase, mass, load } = record;
    const side: AutoMovieCompilerSide = second < record.interval.end
      ? "right"
      : "left";
    const { value: centre, rate: velocity } = readMass(record, second, side);
    const isCarried: boolean = led !== null && led.some(
      ({ body, interval }) => bodies.includes(body) && overlapInTime(interval, record.interval),
    );
    // Of two records that meet, the later one tells the place.
    if (
      !isCarried &&
      !now.some((one) => one.interval.start > record.interval.start && one.bodies.some((
      body,
    ) => bodies.includes(body)))
    )
      placed.push({ bodies, centre: [centre.x, centre.y, centre.z], velocity, edges: [], rank: weakest });

    if (load === null) continue;
    const contacts: ReturnType<typeof passes.readContacts> = passes.readContacts(
      { staging, schedule, pieces, bodies, phase, second, slips: false },
    );
    // Read the supports at their current places. A burden already acts on the group through
    // its applied force, so the contacts by which the group carries it cannot bear the group.
    const bearing: readonly IAutoMovieResolvedContact[] = contacts.value
      .filter(({ at }) => record.bearing.includes(at.relation))
      .map(({ at }) => at);
    if (bearing.length === 0) continue;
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
        centre,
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
    if (!support.success) return support;
    if (
      support.value.edges.length > 0 &&
      support.value.reserve >= -tolerance.distance
    )
      placed.push({ bodies, centre: [null, null, null], velocity: null, edges: support.value.edges, rank: balance });
  }
  return { success: true, value: placed };
}
