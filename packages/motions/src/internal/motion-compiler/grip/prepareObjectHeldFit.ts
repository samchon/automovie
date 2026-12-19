import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareHumanPropGripFit } from "../../object-grips/prepareHumanPropGripFit";
import { prepareHumanPropGripOffset } from "../../object-grips/prepareHumanPropGripOffset";

/** Prepare a rigid prop fit from two displayed grips and their fixed offsets. */
export function prepareObjectHeldFit(
  offsetA: IAutoMovieRigidTransform,
  offsetB: IAutoMovieRigidTransform,
): (
  handA: IAutoMovieRigidTransform,
  handB: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  return prepareHumanPropGripFit(
    prepareHumanPropGripOffset<[]>(offsetA),
    prepareHumanPropGripOffset<[]>(offsetB),
  );
}
