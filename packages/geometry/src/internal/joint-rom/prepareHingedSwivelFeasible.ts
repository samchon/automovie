import type {
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import type { ISwivelJoint } from "./ISwivelJoint";
import { prepareBoxRefusedArcs } from "./prepareBoxRefusedArcs";
import { prepareSwingTwistRefusedArcs } from "./prepareSwingTwistRefusedArcs";

const complementArcs = AutoMovieGeometrySwivelArcsOperations.complementArcs;
const unionArcs = AutoMovieGeometrySwivelArcsOperations.unionArcs;

export function prepareHingedSwivelFeasible(
  props: ISwivelJoint,
): (
  rotation: (swivel: number) => IAutoMovieQuaternion,
) => IAutoMovieSwivelArcs.IArc[] | "all" {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (constraint === null) return (): "all" => "all";
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null) {
    const refusedOf: ReturnType<typeof prepareSwingTwistRefusedArcs> =
      prepareSwingTwistRefusedArcs(props);
    return (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ): IAutoMovieSwivelArcs.IArc[] | "all" => {
      const refused: IAutoMovieSwivelArcs.IArc[] | "all" =
        refusedOf(rotation);
      return refused !== "all" && refused.length === 0
        ? "all"
        : complementArcs(refused);
    };
  }
  const boxRefused: ReturnType<typeof prepareBoxRefusedArcs> =
    prepareBoxRefusedArcs(props);
  return (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ): IAutoMovieSwivelArcs.IArc[] | "all" => {
    const [principal, alternate]: [
    IAutoMovieSwivelArcs.IArc[] | "all",
    IAutoMovieSwivelArcs.IArc[] | "all",
  ] = boxRefused(rotation);
    if (
    (principal !== "all" && principal.length === 0) ||
    (alternate !== "all" && alternate.length === 0)
  )
    return "all";
    const feasible: IAutoMovieSwivelArcs.IArc[] | "all" =
    unionArcs([...complementArcs(principal), ...complementArcs(alternate)]);
  // The union keeps each arc a turn either way too; one copy starts in the
  // turn from 0.
    return feasible === "all"
    ? "all"
    : feasible.filter(
        (arc: IAutoMovieSwivelArcs.IArc): boolean =>
          arc.from >= 0 && arc.from < 360,
      );
  };
}
