import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieStagingAddition, IAutoMovieStagingAdditionLaw, IAutoMovieStagingInterval } from "@automovie/interface";

/** An addition on the coordinate `turn` of one hinge, as many degrees as its law says. */
export function addOver(
  id: string,
  body: string,
  hinge: string,
  during: IAutoMovieStagingInterval,
  law: IAutoMovieStagingAdditionLaw,
  ramp: number = 0,
): IAutoMovieStagingAddition {
  return testInputs.addOver(id, body, hinge, during, law, ramp);
}
