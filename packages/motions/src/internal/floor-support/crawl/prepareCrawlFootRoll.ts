import type {
  IHumanFootOffsetBody,
} from "../../../posture/internal/IHumanFootOffsetBody";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { humanFootHeading } from "../../../posture/internal/humanFootHeading";
import {
  prepareHumanRangeLimit,
} from "../../../compose/internal/prepareHumanRangeLimit";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import {
  prepareHumanFootOffset,
} from "../../../posture/internal/prepareHumanFootOffset";
import {
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import { HumanFootRotation } from "../../../posture/internal/HumanFootRotation";

/*
 * A standing foot rolled onto its toes: the heel rises about the toes' joint,
 * the toes staying flat on the floor, until the toes reach their extension
 * range, and from there the foot turns on the tips of its toes, the toes held
 * at that range. The foot's turn to its tucked heading is taken about the
 * toes' tip throughout, so the toes never slide.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter standing: The standing foot's placement.
 * Parameter heading: The heading the foot turns to as it rolls, degrees about +Y.
 * Parameter lift: The heel's lift at the end of the roll, degrees.
 * Returns: A reader of the foot's placement, its toes' extension in degrees
 * and its toes' joint, world metres, from how far through the roll, the
 * ratio in [0, 1]. The heading, toe range and standing toes' tip are
 * invariant.
 */
export function prepareCrawlFootRoll(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  standing: IAutoMovieMotionHumanFoot.IPlacement,
  heading: number,
  lift: number,
): (ratio: number) => IPrepareRollResult2 {
  const from: number = humanFootHeading(standing.rotation);
  const extension: number = Math.min(
    lift,
    prepareHumanRangeLimit(`${side}Toes`)("flexion") ?? lift,
  );
  const mtpAt = prepareHumanFootPoint(body, side, "mtp")();
  const offset: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "toe");

  // The standing heading is read off the foot in (-180, 180] while the
  // tucked heading is the body's yaw as written, so the turn is taken the
  // short way round: a body facing 270 degrees would otherwise spin its
  // foot almost a whole turn as it rolls.
  const turn: number = AutoMovieEngineMath.wrapDegrees(heading - from);

  // The toes' tip bears throughout: while the toes lie flat the heel's
  // pitch about the toes' joint leaves the tip where it stood, and once
  // they reach their range the foot turns on it. The heading's turn is
  // taken about that tip too; taken about the toes' joint, it would sweep
  // the flat toes across the floor.
  const tip: IAutoMovieVector3 = prepareHumanFootPoint(body, side, "toe")()(
    standing,
  );
  return (ratio: number): IPrepareRollResult2 => {
    const q: number = lift * ratio;
    const toes: number = Math.min(q, extension);
    const rotation: IAutoMovieQuaternion = HumanFootRotation(
      from + (turn * q) / lift,
      -q,
    );
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.subtract(
        tip,
        AutoMovieEngineQuaternion.rotateVector(rotation, offset(toes)),
      ),
      rotation,
    };
    return { placement, toes, mtp: mtpAt(placement) };
  };
}

/*
 * The record of `IPrepareRollResult2`'s site.
 */
type IPrepareRollResult2 = {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  toes: number;
  mtp: IAutoMovieVector3;
};
