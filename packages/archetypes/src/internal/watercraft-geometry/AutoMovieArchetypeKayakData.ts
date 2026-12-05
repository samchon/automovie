import { AutoMovieEngineVector3 } from "@automovie/engine";

const SOURCE: string =
  "Wilderness Systems Pungo 120, 2014–15 catalogue: https://media.pelicaninternational.com/m/71514c2752446fc2/original/WS_14_15_Product_Catalog_Mobile_Version.pdf";

const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const AutoMovieArchetypeKayakData = {
  SOURCE,
  v,
} as const;
