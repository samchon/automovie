import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { placeLinks } from "./placeLinks";
import { readContactSide } from "./readContactSide";

/**
 * Place a frame of a relation in the world at one second.
 *
 * One that a rule makes is read from all links of the bodies that it names.
 *
 * @param within Bodies whose place already waits for this one.
 */
export function placeSide(
  props: AutoMovieKinematicsContactPlacing.IProps, frame: IAutoMovieResolvedFrame, second: number, within: readonly number[] = [],
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  return readContactSide(props, frame, second, placeLinks, within);
}
