import type { IAutoMovieHumanF1 } from "@automovie/interface";

import { realizeHumanEyeGlobe } from "../internal/head/eye-construction/realizeHumanEyeGlobe";
import type { IHumanMouthAssembly } from "../internal/head/mouth-construction/IHumanMouthAssembly";
import { humanMouthParts } from "../internal/head/mouth-construction/humanMouthParts";
import { prepareHumanMouthParts } from "../internal/head/mouth-construction/prepareHumanMouthParts";
import type { IHumanPieceTask } from "./IHumanPieceTask";
import { hydrateHumanSkinMouthLod } from "./hydrateHumanSkinMouthLod";

/** Each arch owns its gum and the ordered cut sequence of its tooth collars. */
export function realizeHumanPiece(
  task: IHumanPieceTask,
): IAutoMovieHumanF1.IPiece[] {
  if (task.group === "eye")
    return [
      realizeHumanEyeGlobe(task, task.params, task.chord, undefined, task.grid),
    ];
  const assembly: IHumanMouthAssembly = prepareHumanMouthParts(
    task.mouth,
    humanMouthParts(task.mouth, task.partStepMm, task.group),
    task.chord,
    hydrateHumanSkinMouthLod(task.lod),
  );
  return task.group === "tongue" ? [assembly.tongue()] : assembly.arch(task.group);
}
