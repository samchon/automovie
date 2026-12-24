import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFrameRates } from "./IFrameRates";
import { curveRates } from "./curveRates";
import { frameLeaves } from "./frameLeaves";
import { frameRates } from "./frameRates";
import { viewOrigin } from "./viewOrigin";
import { viewRates } from "./viewRates";

/**
 * Bound where a frame has to be, as it is seen from the frame in which that is stated, or
 * say what is missing.
 */
export function wantedVariation(
  { staging, pieces, tracks = [] }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "pieces" | "tracks">,
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[],
  { place, attitude }: AutoMovieKinematicsBaseChecking.IWanted,
  seen: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameVariation.IVariation | string {
  const from: IAutoMovieVector3 | string = viewOrigin(
    staging,
    pieces,
    frameLeaves(staging, relations, seen)[0],
    interval,
  );
  if (typeof from === "string") return from;
  const other: IFrameRates | string = frameRates(
    { staging, pieces, tracks, interval, relations, common: 0, from },
    seen,
  );
  if (typeof other === "string") return other;
  const wanted: IFrameRates | null = curveRates(
    place,
    attitude,
    from,
    interval,
  );
  return wanted === null
    ? "The wanted place passes from one piece of its curve into the next one inside the interval."
    : viewRates(other, wanted);
}
