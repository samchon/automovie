import type { IAutoMovieContactMask } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";

import type { ReadContactHeight } from "./ReadContactHeight";
import { prepareContactHeight } from "./prepareContactHeight";
import type { IContactPoint } from "./IContactPoint";

/**
 * Prepare an effector's contact, which classifies each resolved sample as
 * stance when its model-frame Y is at or below sampled ground plus nonnegative
 * tolerance. Missing effectors are false; callback exceptions propagate.
 */
export function plantingPrepareContactMask(
  props: Omit<IAutoMovieContactMask.IProps, "resolved">,
): (resolved: IAutoMovieContactMask.IProps["resolved"]) => boolean[] {
  const { groundAt, tolerance } = props;
  const index: number = AutoMovieEngineBoneIndex[props.effector];
  if (tolerance < 0)
    throw new Error("contact tolerance must be non-negative");
  const height: ReadContactHeight = prepareContactHeight(
    index,
    groundAt,
    tolerance,
  );
  return (resolved: IAutoMovieContactMask.IProps["resolved"]): boolean[] =>
    resolved.map(
      (bones: readonly (IContactPoint | undefined)[]): boolean =>
        height(bones) !== null,
    );
}
