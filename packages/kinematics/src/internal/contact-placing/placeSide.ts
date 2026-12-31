import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IContactSource } from "./IContactSource";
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
  props: IContactSource, frame: IAutoMovieResolvedFrame, second: number, within: readonly number[] = [],
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  return readContactSide(props, frame, second, placeLinks, within);
}
