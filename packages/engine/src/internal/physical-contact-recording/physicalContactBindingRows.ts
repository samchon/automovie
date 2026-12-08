import type {
  IAutoMoviePhysicalContactBindingRows,
  IAutoMoviePoses,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IPhysicalContactPoseReference,
} from "../physical-contact-targets/IPhysicalContactPoseReference";
import {
  preparePhysicalContactBindingRows,
} from "../physical-contact-targets/preparePhysicalContactBindingRows";

export function physicalContactBindingRows(
  input: IAutoMoviePhysicalContactBindingRows.IInput,
): IAutoMoviePhysicalContactBindingRows.IResult {
  /*
   * Prepare one body's relationship witnesses. Same-body endpoints follow the
   * candidate and outside receivers read the original actual snapshot.
   */
  return preparePhysicalContactBindingRows(
    input,
    (body: string, bone: string): IPhysicalContactPoseReference => {
      if (body === input.body)
        return {
          key: bone,
          read: (poses: IAutoMoviePoses): IAutoMovieRigidTransform =>
            poses[bone]!,
        };
      const pose: IAutoMovieRigidTransform = input.actual[body]![bone]!;
      return { read: (): IAutoMovieRigidTransform => pose };
    },
  );
}
