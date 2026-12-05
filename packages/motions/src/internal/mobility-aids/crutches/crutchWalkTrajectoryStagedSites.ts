import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { ICrutchWalkTrajectorySites } from "./ICrutchWalkTrajectorySites";
import { crutchWalkTrajectoryRefuse } from "./crutchWalkTrajectoryRefuse";
import { crutchWalkTrajectoryTipAt } from "./crutchWalkTrajectoryTipAt";

/** Read the sites of a crutch whose named tip stands on the entered floor. */
export function crutchWalkTrajectoryStagedSites(
  side: AutoMovieHumanSide,
  subject: string,
  start: IAutoMovieRigidTransform,
  affordances: readonly IAutoMovieAffordance[],
  ground: number,
): ICrutchWalkTrajectorySites {
  const grip: IAutoMovieAffordance | undefined = affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === "grip",
  );
  const tip: IAutoMovieAffordance | undefined = affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === "tip",
  );
  if (grip === undefined || tip === undefined)
    return crutchWalkTrajectoryRefuse(side, subject, "a crutch declares a grip and a tip");
  if (Math.abs(crutchWalkTrajectoryTipAt(start, tip.frame.translation).y - ground) > FLOOR)
    return crutchWalkTrajectoryRefuse(
      side,
      subject,
      "the crutch does not start on its tip on the floor",
    );
  return { grip: grip.frame.translation, tip: tip.frame.translation };
}

/** How far a staged crutch tip may stand off the floor, metres. */
const FLOOR: number = 0.01;
