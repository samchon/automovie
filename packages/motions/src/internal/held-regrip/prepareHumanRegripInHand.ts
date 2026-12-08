import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IHumanRegripInHand } from "./IHumanRegripInHand";
import { humanRegripRolled } from "./humanRegripRolled";
import { humanRegripShifted } from "./humanRegripShifted";
import { humanRegripStill } from "./humanRegripStill";
import { prepareHumanRegripShape } from "./prepareHumanRegripShape";

/**
 * A shift's or a roll's in-hand displacement at a progress: the rigid
 * displacement d in the hand's frame that, composed before the offset the
 * grip stored (R_d p + t_d, R_d R), carries the prop from where it is held to
 * its end. A shift ends where a grip of the site `site` would hold it
 * (`HumanGrasp`); a roll carries it from the forefinger's pad to the little
 * finger's across the relaxed hand, turning about the palm's normal by that
 * distance over the radius of the site's cylinder.
 *
 * Throws an `affordance` refusal on `move.site` for a site the prop lacks,
 * and a `parameter` refusal on `move.site` for a rolled site with no radius.
 */
export function prepareHumanRegripInHand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  move: IHumanRegripInHand,
): (ratio: number) => IAutoMovieMotionHumanContactWindow.IInHandResult {
  const { hand } = humanRegripStill(context, side);
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const read: IAutoMovieMotionHumanProp = reader.prop;
  const frame: IAutoMovieRigidTransform = reader.frame(context.offset);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    side,
    "grip",
  )().point;
  // Held props ride the grip socket with the wrist's rotation: both ends are
  // expressed in that frame, so the displacement turns about the same origin
  // as the hold.
  const start: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(frame.position, hand.position),
      ),
      socket,
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  };
  const end: IAutoMovieRigidTransform =
    move.type === "shift"
      ? humanRegripShifted(context, side, read, frame, move.site, socket)
      : humanRegripRolled(context, side, read, move.site, start);
  const arc: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      end.rotation,
      AutoMovieEngineQuaternion.inverse(start.rotation),
    ),
  );
  const turning: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.identity(),
      arc,
    );
  const along: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(start.position, end.position);
  const shape: (ratio: number) => number = prepareHumanRegripShape();
  return (
    ratio: number,
  ): IAutoMovieMotionHumanContactWindow.IInHandResult => {
    const s: number = shape(ratio);
    const rotation: IAutoMovieQuaternion = turning(s);
    return {
      position: AutoMovieEngineVector3.subtract(
        along(s),
        AutoMovieEngineQuaternion.rotateVector(rotation, start.position),
      ),
      rotation,
    };
  };
}
