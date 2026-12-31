import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieStagingBody } from "@automovie/interface";

/** The ground with its site `floor`, whose frame is that of the world. */
export function placeGround(): IAutoMovieStagingBody {
  return testInputs.placeGround();
}
