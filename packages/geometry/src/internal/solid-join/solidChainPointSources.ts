import type {
  IAutoMovieLoftChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/**
 * Identity of the chain and position reader sealed together by solidChainSurface.
 * A separately supplied surface can have the same name, chart and positions
 * and still report its own findings. Its point calls must then run.
 */
export const solidChainPointSources: WeakMap<IAutoMovieSolidSurface, {
  readonly chain: IAutoMovieLoftChain;
  readonly point: NonNullable<IAutoMovieSolidSurface["point"]>;
}> = new WeakMap();
