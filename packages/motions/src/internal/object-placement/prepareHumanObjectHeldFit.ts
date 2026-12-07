import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { prepareHumanPropGripOffset } from "../object-grips/prepareHumanPropGripOffset";
import { prepareHumanPropGripFit } from "../object-grips/prepareHumanPropGripFit";

/** Prepare a rigid prop fit from two displayed grips and their fixed offsets. */
export function prepareHumanObjectHeldFit(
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
