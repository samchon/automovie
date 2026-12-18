import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelHull } from "./IModelHull";

/** A solid's collider in its own frame, without a placement or a material. */
export type ModelCollider =
  | { kind: "box"; halfExtents: IAutoMovieVector3 }
  | { kind: "sphere"; radius: number }
  | { kind: "capsule"; radius: number; halfLength: number }
  | ({ kind: "hull" } & IModelHull);
