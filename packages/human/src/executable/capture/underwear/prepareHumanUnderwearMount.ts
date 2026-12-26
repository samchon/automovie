import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";

import { takeHumanProduct } from "../../takeHumanProduct";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import { fitHumanUnderwear } from "./fitHumanUnderwear";
import { mountHumanDressingFit } from "./mountHumanDressingFit";

/**
 * Bind fitted layers to posed skin, including corrective morphs. Test the
 * actual float32 draw buffers against that pose. A pose that leaves skin bare
 * or strains the cloth is drawn as it is, and its report names the faults. Only
 * where a layer has no place on the pose both stay hidden: the message then
 * names the reason, and the report is the cause of the error.
 *
 * The garments are cut and fitted once, to the rest shape the instance has
 * when they are mounted. A later change of that shape leaves them hidden.
 */
export function prepareHumanUnderwearMount(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: IAutoMovieHumanUnderwear,
  readSource = prepareHumanDrawSource(),
  compiler?: AutoMovieCompiler,
  required: boolean = false,
): IHumanUnderwearMount {
  return mountHumanDressingFit(skin, instance, () => takeHumanProduct(
    "the fitted sports set", fitHumanUnderwear(skin, choice, compiler), required,
  ), readSource, required);
}
