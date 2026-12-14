import type { IAutoMovieHingedChainGeometry } from "@automovie/interface";

export type IHingedArmSwivelChain = Pick<
  IAutoMovieHingedChainGeometry,
  "midOffset" | "midRest" | "endOffset" | "hinge"
>;
