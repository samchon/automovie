import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { withHumanWarnings } from "../model/withHumanWarnings";
import { garmentWearer } from "./garmentWearer";

/** Freeze the real skin and its landmarks at the requested fitting stance. */
export function poseGarmentWearer(
  skin: IAutoMovieHumanPreparedSkin,
  values: readonly IAutoMovieRigPose.IValue[],
  binding: AutoMovieHumanGarmentWearer.Result<AutoMovieHumanGarmentWearer.IBinding> = garmentWearer(skin),
): AutoMovieHumanGarmentWearer.Result<IAutoMovieGarmentWearer> {
  if (!binding.success) return binding;
  if (!values.length) return { success: true, value: binding.value.neutral };
  const instance = skin.instantiate();
  try {
    const result = instance.applyPose({ root: null, values });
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
