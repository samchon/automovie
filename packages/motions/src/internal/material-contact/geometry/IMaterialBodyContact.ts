import { type AutoMovieEnginePhysics } from "@automovie/engine";

export type IMaterialBodyContact = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact
>;
