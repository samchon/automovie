import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanMaterialPathCreate } from "../../kinematics/material-path/humanMaterialPathCreate";
import { humanF1TrunkLengthMap } from "../../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";

/**
 * The trunk's path at the person in f1's material stations: the placed straight path read through the trunk's own map
 * (`AutoMovieHumanF1TrunkLength.map`), which stretches the trunk between the hip centres and suprasternale as its landmarks covary, the
 * neck from suprasternale to the side of the head's underside, and translates the head above it. The neck's oblique top is the trunk's
 * reliefs (`AutoMovieHumanF1TrunkLength.reliefs`).
 *
 * @param placed The trunk family placed on the person's chain.
 * @param frames The person's segment frames.
 * @returns The path in material stations; the placed path itself at f1's trunk.
 */
export function humanF1NativePathTrunk(
  placed: IAutoMovieHumanConicLoft.IFamily,
  frames: IAutoMovieHumanF1Placement.IFrames,
): IAutoMovieViewAxis.IAxis {
  return humanMaterialPathCreate(
    humanConicLoftAxis(placed),
    humanF1TrunkLengthMap(
      frames,
      placed.centres[1]! as [number, number, number],
    ),
  );
}
