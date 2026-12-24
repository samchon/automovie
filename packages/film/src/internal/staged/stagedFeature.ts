import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { IStagedFeature } from "./IStagedFeature";
import { linkFrame } from "./linkFrame";

/** The frame of a feature in the world. Null while its body does not exist. */
export function stagedFeature(
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  feature: IStagedFeature,
): IAutoMovieRigidTransform | null {
  const body: IAutoMovieStagedSampleBody = sample.bodies[feature.body]!;
  return body.type === "present"
    ? AutoMovieGeometryRigidTransform.prepareCompose(linkFrame(body, feature.link))(
        feature.local,
      )
    : null;
}
