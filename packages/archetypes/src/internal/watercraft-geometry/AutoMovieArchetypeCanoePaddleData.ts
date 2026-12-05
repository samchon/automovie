import { AutoMovieEngineVector3 } from "@automovie/engine";

const SOURCE: string =
  "Bending Branches Expedition Plus product specifications: https://www.bendingbranches.com/products/expedition-plus";

const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const AutoMovieArchetypeCanoePaddleData = {
  SOURCE,
  v,
} as const;
