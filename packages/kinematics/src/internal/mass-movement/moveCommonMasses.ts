import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { moveCommonMass } from "./moveCommonMass";
import { refuseMass } from "./refuseMass";

/** Move groups of bodies. Without a hold between them each moves by itself. */
export function moveCommonMasses(props: AutoMovieKinematicsMassMovement.IProps): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer> {
  const [hold] = props.holds;
  if (hold)
    return refuseMass(MASS_MOVEMENT, "unsupported", hold.relation, "Groups without a hold between them", `\`holds\`: relation ${hold.relation} passes an unknown force between group ${hold.a} and group ${hold.b}. Groups that hold each other are not implemented yet.`, "State the force of the relation as `applied` on both groups, or wait for a version that has it.");
  const groups: AutoMovieKinematicsMassMovement.IMovement[] = [];
  for (const group of props.groups) {
    const moved: IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IMovement> = moveCommonMass(props, group);
    if (!moved.success) return moved;
    groups.push(moved.value);
  }
  return { success: true, value: { groups } };
}
