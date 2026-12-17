import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";

/** Put the chair's named face at the existing sweep's front edge and height. */
export function placeSeatedSweepChair(
  seat: IAutoMovieMotionHumanSeated.ISeat,
): IAutoMovieMotionHumanProp {
  const model = requireArchetypeFixture(
    AutoMovieArchetypeSeat.create({
      kind: "dining",
      ...(seat.depth === undefined ? {} : { seatDepth: seat.depth }),
    }),
  );
  const edge = model.affordance("seat").frame.translation;
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    seat.yaw,
  );
  return AutoMovieMotionHumanObject.prop("chair", model, {
    at: AutoMovieCoreVector3.subtract(
      seat.at,
      AutoMovieCoreQuaternion.rotateVector(turn, edge),
    ),
    yaw: seat.yaw,
    fixed: true,
  });
}
