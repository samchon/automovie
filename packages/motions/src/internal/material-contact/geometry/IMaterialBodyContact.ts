import { type AutoMovieCorePhysics } from "@automovie/core";

export type IMaterialBodyContact = ReturnType<
  typeof AutoMovieCorePhysics.preparePhysicalShapeFaceContact
>;
