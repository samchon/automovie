import type { IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";

type IReader = AutoMoviePhysicsInfluencePreparing.IReader;

/** Prepare the influences that `influencesOnFlight` has written, and tell what is found at their body. */
export function prepareForces(
  props: AutoMoviePhysicsInfluencePreparing.IProps,
  tell: IPasses["tell"],
): IReader {
  const prepared: IAutoMovieStagingResult<IReader, IReader> = AutoMoviePhysicsInfluencePreparing.prepare(props);
  for (const finding of findingsOf(prepared))
    tell({ ...finding, segments: ["bodies", props.body.body] });
  return prepared.value;
}
