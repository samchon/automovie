import type { IAutoMovieCompilerGenerator } from "@automovie/compiler";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { restoreHumanSkin } from "../../skin-rig/restoreHumanSkin";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";

/** The registered generator hands out a detached answer. A custom generator may return its own storage. */
export function restoreHumanMasterSkin(
  data: Parameters<typeof restoreHumanSkin>[0],
  generator: IAutoMovieCompilerGenerator = HUMAN_TEST_MASTER_GENERATOR,
): IAutoMovieHumanPreparedSkin {
  return restoreHumanSkin(generator === HUMAN_TEST_MASTER_GENERATOR ? data : structuredClone(data));
}
