import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { readMass } from "./readMass";
import { supportsAt } from "./supportsAt";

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

  const { staging } = timed;
  const { tolerance } = staging.staging;
  const balance: AutoMovieStagingRank = AutoMovieKinematicsStagingReading.defaultRank(
    { of: "balance" },
  );
  const weakest: AutoMovieStagingRank = 1 +
    Math.max(balance, ...staging.statements.map((
    { rank },
  ) => rank ?? 0));
  const supports: ReturnType<typeof supportsAt> = supportsAt(
    timed,
    { pieces, masses: now },
    second,
  );
  const placed: AutoMovieKinematicsPoseSolve.IMassPlace[] = [];
  for (const record of now) {
    const { bodies } = record;
    const isCarried: boolean = !isRootOpen && record.leads === true;
    // Of two records that meet, the later one tells the place.
    if (
      !isCarried &&
      !now.some((one) => one.interval.start > record.interval.start && one.bodies.some((
      body,
    ) => bodies.includes(body)))
    ) {
      const side: AutoMovieCompilerSide = second < record.interval.end
        ? "right"
        : "left";
      const { value: { x, y, z }, rate: velocity } = readMass(record, second, side);
      placed.push({ bodies, centre: [x, y, z], velocity, edges: [], rank: weakest });
    }

    const support = supports.find((one) => one.record === record)?.support;
    if (
      support !== undefined &&
      support.edges.length > 0 &&
      support.reserve >= -tolerance.distance
    )
      placed.push({ bodies, centre: [null, null, null], velocity: null, edges: support.edges, rank: balance });
  }
  return { success: true, value: placed };
}
