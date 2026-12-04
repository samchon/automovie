import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";

export function chain(
  context: IAutoMovieHumanSurfaceContext,
  name: string,
): IAutoMovieLoftChain {
  const found: IAutoMovieLoftChain | undefined = context.chains.get(name);
  if (found === undefined)
    throw new Error(`Calibration lacks the ${name} chain`);
  return found;
}
