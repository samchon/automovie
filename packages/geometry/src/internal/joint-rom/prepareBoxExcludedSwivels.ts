import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import type { ISwivelJoint } from "./ISwivelJoint";
import { prepareBoxRefusedArcs } from "./prepareBoxRefusedArcs";
import { prepareSwingTwistExcludedSwivels } from "./prepareSwingTwistExcludedSwivels";

const prepareArcsCover = AutoMovieGeometrySwivelArcsOperations.prepareArcsCover;

export function prepareBoxExcludedSwivels(
  props: ISwivelJoint,
): (
  rotation: (swivel: number) => IAutoMovieQuaternion,
) => (low: number, high: number) => boolean {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (constraint === null)
    return (): ((low: number, high: number) => boolean) => (): boolean =>
      false;
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null) {
    const joint: IAutoMovieJointRotationFrame | undefined = props.joint;
    return joint === undefined
      ? (): ((low: number, high: number) => boolean) => (): boolean => false
      : prepareSwingTwistExcludedSwivels({
          basis: props.basis,
          frame: props.frame,
          constraint,
          joint,
        });
  }

  // Each chart's refused arcs (`prepareBoxRefusedArcs`), built once and read by
  // every test of the sweep: a swivel is refused where both charts refuse it.
  const refused: ReturnType<typeof prepareBoxRefusedArcs> =
    prepareBoxRefusedArcs(props);
  return (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ): ((low: number, high: number) => boolean) => {
    const [principal, alternate]: [
      IAutoMovieSwivelArcs.IArc[] | "all",
      IAutoMovieSwivelArcs.IArc[] | "all",
    ] = refused(rotation);
    const principalCovers: (low: number, high: number) => boolean =
      prepareArcsCover(principal);
    const alternateCovers: (low: number, high: number) => boolean =
      prepareArcsCover(alternate);
    return (low: number, high: number): boolean =>
      principalCovers(low, high) && alternateCovers(low, high);
  };
}
