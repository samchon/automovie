import type { IAutoMovieFrameOffset } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/test/staging/onPart";

/**
 * A frame that rides the root of an animal or a machine and has the axes of the world while it
 * stands as it was placed: `+Y` up and `+Z` ahead for one that was placed facing ahead.
 *
 * The root link of a rig may lie in any attitude, and what is stated of a trunk or a hull shall
 * not depend on it.
 *
 * @param shift Metres from the root in these axes, such as back to over the hind feet.
 */
export function levelOf(
  { body }: Pick<IPlacedModel, "body">,
  shift?: IAutoMovieFrameOffset.IShift,
): IAutoMovieFrameOffset {
  const { x, y, z, w } = body.start!.place.rotation;
  return shifted(
    shifted(onPart(body.id), undefined, { x: -x, y: -y, z: -z, w }),
    shift,
  );
}
