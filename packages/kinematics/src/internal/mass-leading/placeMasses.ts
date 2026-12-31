import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { prepareCentreRank } from "./prepareCentreRank";
import { readMass } from "./readMass";
import { activeSupports } from "./activeSupports";
import { type supportsAt } from "./supportsAt";

/**
 * Tell a solve at one second where each common mass has to be.
 *
 * The borders within which the contacts bear it count as support does (`supportsAt`). A root that goes as its
 * mass does has taken the way of the mass already. The joints then hear the borders alone: asked
 * for the place too, they would bend to the ends of their ranges for what the root could give
 * by itself. Where something else leads the root, only the joints can bring the mass to its way.
 * Its place then counts after every wish, so a wish may use all of the ground that bears the
 * body, and a joint that nothing asks for keeps the mass on its way.
 *
 * A mass that leans on another group is borne by that hold too, so it may be outside of what its
 * own contacts bear. Their borders are left out there.
 *
 * @param isRootOpen Whether the solve still finds the roots that their mass carries. Then it is told
 *   their places too, because no root has taken the way of its mass yet.
 * @param rank The priority of a centre after the wishes of this declaration.
 * @param measured All support readings already made for the same movement and second, including
 *   both sides of a handover. An empty result also settles the question.
 */
export function placeMasses(
  timed: ITimed,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
  isRootOpen: boolean = false,
  rank?: ReturnType<typeof prepareCentreRank>,
  measured?: ReturnType<typeof supportsAt>,
  now: readonly IMovement.IMass[] = masses.filter(
    ({ interval: { start, end } }) => start <= second && second <= end,
  ),
): IAutoMovieStagingResult<readonly AutoMovieKinematicsPoseSolve.IMassPlace[]> {
  if (now.length === 0) return { success: true, value: [] };

  const latest = new Map<number, number>();
  let loaded = false;
  for (const record of now) {
    if (record.load !== null && record.bearing.length) loaded = true;
    for (const body of record.bodies)
      latest.set(body, Math.max(latest.get(body) ?? -Infinity, record.interval.start));
  }
  const heard = (record: IMovement.IMass): boolean =>
    (isRootOpen || !record.leads) && record.bodies.every((body) => latest.get(body)! <= record.interval.start);
  const centres = now.some(heard);
  if (!loaded && !centres) return { success: true, value: [] };
  const { staging } = timed;
  const { tolerance } = staging.staging;
  const balance: AutoMovieStagingRank = AutoMovieKinematicsStagingReading.defaultRank(
    { of: "balance" },
  );
  const weakest: AutoMovieStagingRank = centres
    ? (rank ?? prepareCentreRank(timed))(balance)
    : balance;
  const readings = measured ?? (loaded ? activeSupports(timed, pieces, now, second) : []);
  const supports = new Map(readings.map((one) => [one.record, one] as const));
  const placed: AutoMovieKinematicsPoseSolve.IMassPlace[] = [];
  for (const record of now) {
    const { bodies } = record;
    const reading = supports.get(record);
    // Of two records that meet, the later one tells the place.
    if (centres && heard(record)) {
      const side: AutoMovieCompilerSide = second === record.interval.end &&
        record.interval.start < second ? "left" : "right";
      const { value: { x, y, z }, rate: velocity } = reading?.centre ?? readMass(record, second, side);
      placed.push({ bodies, centre: [x, y, z], velocity, edges: [], rank: weakest });
    }

    const support = reading?.support;
    if (
      support !== undefined &&
      support.edges.length > 0 &&
      support.reserve >= -tolerance.distance
    )
      placed.push({ bodies, centre: [null, null, null], velocity: null, edges: support.edges, rank: balance });
  }
  return { success: true, value: placed };
}
