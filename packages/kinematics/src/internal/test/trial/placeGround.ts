import * as testInputs from "@automovie/config";
import type { IAutoMovieStagingBody } from "@automovie/interface";

/** The ground with its site `floor`, whose frame is that of the world. */
export function placeGround(): IAutoMovieStagingBody {
  return testInputs.placeGround();
}
