import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { withHumanWarnings } from "../model/withHumanWarnings";
import { garmentWearer } from "./garmentWearer";

/** Freeze the real skin and its landmarks at the requested fitting stance. */
export function poseGarmentWearer(
  skin: IAutoMovieHumanPreparedSkin,
  joints: readonly IAutoMovieJointPose[],
  binding: Wearer.Result<Wearer.IBinding> = garmentWearer(skin),
): Wearer.Result<IAutoMovieGarmentWearer> {
  if (!binding.success) return binding;
  if (!joints.length) return { success: true, value: binding.value.neutral };
  const instance = skin.instantiate();
  try {
    const result = instance.applyPose({
      skeleton: skin.skeleton.id,
      root: null,
      joints: [...joints],
    });
    if (!result.success)
      return { success: false, value: null, errors: result.errors };
    return withHumanWarnings(
      result.warnings,
      binding.value.pose(instance, result.value.revision),
    );
  } finally {
    instance.dispose();
  }
}
