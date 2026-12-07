import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGripPressed } from "./IHumanGripPressed";

/** The selective set-down grip's contacts, read on one placed hand. */
export interface ISelectiveSetDownGripMeasure {
  selected(
    shape: IAutoMoviePhysicalShapeBox,
    frame: IAutoMovieRigidTransform,
    axis?: IAutoMovieVector3,
  ): boolean;
  pinchGaps(
    shape: IAutoMoviePhysicalShapeBox,
    frame: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ): string;
  retained(
    shape: IAutoMoviePhysicalShapeBox,
    frame: IAutoMovieRigidTransform,
    axis?: IAutoMovieVector3,
  ): boolean;
  clear(
    shape: IAutoMoviePhysicalShape,
    frame: IAutoMovieRigidTransform,
    pressed?: IHumanGripPressed,
  ): boolean;
  clearanceFailure(
    shape: IAutoMoviePhysicalShape,
    frame: IAutoMovieRigidTransform,
    pressed: IHumanGripPressed,
  ): string | undefined;
}
