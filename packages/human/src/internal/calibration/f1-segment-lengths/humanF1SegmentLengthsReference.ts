import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";

import { humanF1CentresJoint } from "../../native-body/f1-centres/humanF1CentresJoint";
import { HUMAN_F1_PLACING_CHAIN } from "../../native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_POINTS } from "../../native-body/f1-placing/HUMAN_F1_PLACING_POINTS";
import { HUMAN_F1_FINGERS } from "../f1-segment-lengths-data/HUMAN_F1_FINGERS";
import { humanF1SegmentLengthsAxes } from "./humanF1SegmentLengthsAxes";

/**
 * f1's own lengths, read from her chain and datums.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Each length is the norm or projection of the stored offset its definition names.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One reading per field.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No length is a stored literal; an absent joint is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work over the chain.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one plain record.
 */
export function humanF1SegmentLengthsReference(): IAutoMovieHumanF1SegmentLengths.IFields {
  const { hand, foot } = humanF1SegmentLengthsAxes();
  const phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> =
    Object.fromEntries(
      HUMAN_F1_FINGERS.map(
        (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
          const [a, b] =
            digit === "thumb"
              ? ["thumb.proximal", "thumb.distal"]
              : [digit + ".middle", digit + ".distal"];
          return [
            digit,
            [
              AutoMovieEngineSolidVector.norm(
                humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, a!).offset,
              ),
              AutoMovieEngineSolidVector.norm(
                humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, b!).offset,
              ),
              AutoMovieEngineSolidVector.norm(
                HUMAN_F1_PLACING_POINTS[digit + "End"]!.local,
              ),
            ],
          ];
        },
      ),
    );
  return {
    upperArm: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "forearm").offset,
    ),
    forearm: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "hand").offset,
    ),
    thigh: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "tibia").offset,
    ),
    shank: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "foot").offset,
    ),
    pelvisToThorax: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "thorax").offset,
    ),
    thoraxToHead: AutoMovieEngineSolidVector.norm(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "head").offset,
    ),
    headHeight: HUMAN_F1_PLACING_POINTS["axisCrown"]!.local[1]!,
    handLength: AutoMovieEngineSolidVector.dot(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "middle.proximal").offset,
      hand[0],
    ),
    handBreadth: AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "index.proximal").offset,
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "pinky.proximal").offset,
      ),
      hand[1],
    ),
    footLength: AutoMovieEngineSolidVector.dot(
      HUMAN_F1_PLACING_POINTS["footEnd"]!.local,
      foot[0],
    ),
    footBreadth: AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "bigtoe.proximal").offset,
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "littletoe.proximal").offset,
      ),
      foot[1],
    ),
    phalanges,
  };
}
