import type {
  IAutoMovieHumanSurfaceContext,
  IAutoMovieLoftChain,
} from "@automovie/interface";

/** Calibration chain by name; a missing chain is a calibration defect. */
export function humanBodySurfaceReadChain(
  context: IAutoMovieHumanSurfaceContext,
  name: string,
): IAutoMovieLoftChain {
  const found: IAutoMovieLoftChain | undefined = context.chains.get(name);
  if (found === undefined)
    throw new Error(`Calibration lacks the ${name} chain`);
  return found;
}
