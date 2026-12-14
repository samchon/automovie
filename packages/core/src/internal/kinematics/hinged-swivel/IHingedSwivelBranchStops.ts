import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
} from "@automovie/interface";

export type IHingedSwivelBranchStops = (
  distance: number,
  range: IAutoMovieHingedChainGeometry["range"],
) => IAutoMovieHingedArmSwivel.IStop[] | null;
