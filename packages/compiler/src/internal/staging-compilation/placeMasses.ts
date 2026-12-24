import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedContact,
  IAutoMovieResolvedMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassSupport, AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { readMass } from "./readMass";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Rank of what bears a body, as the ranks of a staging have it. */
const SUPPORT: AutoMovieStagingRank = 300;

/**
 * Tell a solve at one second where each common mass has to be.
 *
 * The borders within which the contacts bear it count as support does. The place on its way
 * counts after every wish, so a wish may use all of the ground that bears the body, and a
 * joint that nothing asks for keeps the mass on its way.
 *
 * Where one phase follows another both are read, because one pose serves both.
 */
export function placeMasses(
  timed: ITimed,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsPoseSolve.IMassPlace[]> {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  const weakest: AutoMovieStagingRank = 1 + Math.max(SUPPORT, ...staging.statements.map(({ rank }) => rank ?? 0));
  const placed: AutoMovieKinematicsPoseSolve.IMassPlace[] = [];
  const now: readonly IAutoMovieResolvedMass[] = masses.filter(({ interval: { start, end } }) => start <= second && second <= end);
  for (const record of now) {
    const { bodies, phase, mass, loads } = record;
    const { value: centre, rate: velocity } = readMass(record, record.centre, second);
    // Of two records that meet, the later one tells the place.
    if (!now.some((one) => one.interval.start > record.interval.start && one.bodies.some((body) => bodies.includes(body))))
      placed.push({ bodies, centre: [centre.x, centre.y, centre.z], velocity, edges: [], rank: weakest });

    const contacts: ReturnType<typeof passes.readContacts> = passes.readContacts({ staging, schedule, pieces, bodies, phase, second });
    if (!contacts.success) return contacts;
    const bearing: readonly IAutoMovieResolvedContact[] = contacts.value
      .map(({ at }) => at)
      .filter(({ relation }) => loads.some((load) => load.relation === relation));
    if (bearing.length === 0) continue;
    let force: IAutoMovieVector3 = NONE;
    let moment: IAutoMovieVector3 = NONE;
    for (const load of loads) {
      if (!bearing.some(({ relation }) => relation === load.relation)) continue;
      const push: IAutoMovieVector3 = readMass(record, load.force, second).value;
      const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(readMass(record, load.point, second).value, centre);
      force = AutoMovieGeometryVector3.add(force, push);
      moment = AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(arm, push));
      if (load.moment !== null) moment = AutoMovieGeometryVector3.add(moment, readMass(record, load.moment, second).value);
    }
    // What the contacts give together is asked of them again, so what else acts needs no name here.
    const support: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = passes.measureSupport({
      mass,
      gravity,
      centre,
      acceleration: AutoMovieGeometryVector3.addScaled(gravity, force, 1 / mass),
      turning: moment,
      force: NONE,
      moment: NONE,
      contacts: bearing,
      tolerance: tolerance.distance,
      loads: false,
    });
    if (!support.success) return support;
    if (support.value.edges.length > 0)
      placed.push({ bodies, centre: [null, null, null], velocity: null, edges: support.value.edges, rank: SUPPORT });
  }
  return { success: true, value: placed };
}
