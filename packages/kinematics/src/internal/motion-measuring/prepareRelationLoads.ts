import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { findLoadOver } from "./findLoadOver";

/**
 * Prepare a stateless relation-load reader that performs zero mass-support or equilibrium work.
 *
 * Inactive relations return `null`; active relations explicitly report `unknown` because
 * mass-bearing force equilibrium is excluded from Kinematics.
 */
export function prepareRelationLoads(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant" | "occurrences" = "reader",
): AutoMovieKinematicsLoadReading.IReader {
  const { motion, staging } = props;
  const index: Int32Array | undefined = demand === "occurrences"
    ? new Int32Array(staging.statements.length + motion.relations.length)
    : undefined;
  return {
    ...(index !== undefined && { index }),
    over: ({ relation, interval, most }) =>
      findLoadOver({ ...props, relation, interval, most }),
    read(second, side) {
      return motion.relations.map(({ interval }) =>
        holdsAt(interval, second, side)
          ? { type: "unknown", missing: EXCLUDED_LOAD_REASON }
          : null,
      );
    },
  };
}

const EXCLUDED_LOAD_REASON: string =
  "Relation force loads require excluded mass-support equilibrium and are not computed in Kinematics.";
