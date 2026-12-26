import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";

/**
 * Lay the skin of a form round one person's bones, with the person's girths.
 *
 * @param joints Joints of the trunk or the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @param miss Told of each girth that the skin does not reach.
 * @param line Way across the limb onto which a form with a lean turns its sections.
 */
export function prepareHumanLimbTube(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
  body: IHumanGirths, miss?: HumanGirthMiss, line?: AutoMovieVector3Tuple, guard: boolean = false,
): IHumanLimbTube {
  return prepareHumanLimbFit(form, body, miss)(joints, front, line, guard);
}
