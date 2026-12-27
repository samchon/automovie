import type { IAutoMovieHumanPartFactories } from "../../../model";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";

/** Resolve a declared name without consulting inherited properties. */
export function humanEarFactory(
  name: string,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanPartFactories.IEar | undefined {
  if (Object.hasOwn(HUMAN_EAR_FACTORIES, name))
    return HUMAN_EAR_FACTORIES[name];
  const ears = factories?.ears;
  return ears && Object.hasOwn(ears, name) ? ears[name] : undefined;
}
