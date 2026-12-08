import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
} from "@automovie/interface";

import { prepareArticulatedRigBinding } from "./prepareArticulatedRigBinding";
import { prepareArticulatedRigReader } from "./prepareArticulatedRigReader";

export function prepareArticulatedRig<Bone extends string>(
  rig: IAutoMovieArticulatedRig<Bone>,
): IAutoMovieArticulatedRigReader<Bone> {
  return prepareArticulatedRigReader(prepareArticulatedRigBinding(rig));
}
