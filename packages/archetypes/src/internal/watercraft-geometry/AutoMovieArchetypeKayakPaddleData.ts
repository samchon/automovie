import { AutoMovieEngineVector3 } from "@automovie/engine";

const SOURCE: string =
  "Werner Skagit FG adjustable straight shaft: https://wernerpaddles.com/products/werner-skagit-fg-adjustable-straight-shaft-kayak-paddle";

const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const AutoMovieArchetypeKayakPaddleData = {
  SOURCE,
  v,
} as const;
