import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareHumanHeldClosure } from "./prepareHumanHeldClosure";

/**
 * Turn and lift the bottle cap while the other hand steadies the bottle.
 *
 * @see https://pubmed.ncbi.nlm.nih.gov/21452681/
 */
export function prepareHumanBottleOpening(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IOpenBottle>,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanHeldClosure(
    context,
    context.params.bottle,
    context.params.cap,
    "openBottle",
  );
}
