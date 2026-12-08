import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { IComposed } from "./IComposed";
import type { ICoordinateSweepQuery } from "./ICoordinateSweepQuery";
import { lined } from "./lined";
import { prepareSpan } from "./prepareSpan";
import { searched } from "./searched";

/*
 * A reader of one coordinate's least-error joint by the held joint, null where
 * the clamp holds the coordinate.
 */
export function prepareLine(
  axis: IPrepareClinicalAxisClinicalAxis,
  compose: IJointComposer,
): (
  query: ICoordinateSweepQuery,
) => (held: IAutoMovieJointPose) => IComposed | null {
  return ({
    local,
    clamp,
    composed,
  }: ICoordinateSweepQuery): ((
    held: IAutoMovieJointPose,
  ) => IComposed | null) => {
    const span: (held: IAutoMovieJointPose) => [number, number] | null =
      prepareSpan(axis, clamp);
    return (held: IAutoMovieJointPose): IComposed | null => {
      const range: [number, number] | null = span(held);
      if (range === null) return null;
      // The held joint with the coordinate moved, admitted through the live clamp.
      const admit = (value: number): IAutoMovieJointPose =>
        clamp.admit(clamp.props.clamp, axis.moved(held, value));
      return (
        lined(axis, compose, local, held, range, admit, composed) ??
        searched(range, (value: number): IComposed => composed(admit(value)))
      );
    };
  };
}
