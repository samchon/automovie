import type { IAutoMovieStagedRelation } from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import type { ILoadSearch } from "./ILoadSearch";

/**
 * Report relation force-bound queries as uncalculated without running mass-support equilibrium.
 */
export function findLoadOver(
  props: AutoMovieKinematicsLoadReading.IOverProps,
  _search?: ILoadSearch,
): AutoMovieKinematicsLoadReading.IOver {
  const { motion, relation: number } = props;
  const relation: IAutoMovieStagedRelation | undefined = motion.relations[number];
  if (relation === undefined)
    return { second: null, missing: `relation ${number} in the motion` };
  const start: number = Math.max(props.interval.start, relation.interval.start);
  const end: number = Math.min(props.interval.end, relation.interval.end);
  if (start >= end) return { second: null, missing: null };
  return {
    second: null,
    missing: "Relation force loads require excluded mass-support equilibrium and are not computed in Kinematics.",
  };
}
