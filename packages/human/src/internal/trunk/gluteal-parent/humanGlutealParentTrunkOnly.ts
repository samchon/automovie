import type {
  IAutoMovieHumanGlutealParent,
  IAutoMovieGeometryError,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { HumanGlutealParentField } from "./HumanGlutealParentField";
import { humanGlutealParentPrepare } from "./humanGlutealParentPrepare";
import { humanGlutealParentTrunkChord } from "./humanGlutealParentTrunkChord";

/** Read one actual trunk without inventing an unrelated leg parent. */
export function humanGlutealParentTrunkOnly(
  part: IAutoMovieViewPart,
): IAutoMovieGeometryError.IResult<IAutoMovieHumanGlutealParent.IParent> {
  const prepared: IAutoMovieGeometryError.IResult<HumanGlutealParentField> = humanGlutealParentPrepare(
    part,
  );
  if (!prepared.success) return prepared;
  const field: HumanGlutealParentField = prepared.value;
  return {
    success: true,
    value: {
      parts: [part],
      sources: [field],
      chord(
        y: number,
        z: number,
      ): IAutoMovieGeometryError.IResult<IAutoMovieHumanGlutealParent.IChord[]> {
        return humanGlutealParentTrunkChord(field, y, z);
      },
    },
  };
}
