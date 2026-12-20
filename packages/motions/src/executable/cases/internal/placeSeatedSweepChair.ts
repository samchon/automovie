import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeSeat } from "@automovie/archetypes";

import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import type { IPlacedSeat } from "./IPlacedSeat";

/** Put the chair's named face at the existing sweep's front edge and height. */
export function placeSeatedSweepChair(
  seat: IPlacedSeat,
): IAutoMovieMotionHumanProp {
  const model = requireArchetypeFixture(
    AutoMovieArchetypeSeat.create({
      kind: "dining",
      ...(seat.depth === undefined ? {} : { seatDepth: seat.depth }),
    }),
  );
  const edge = model.affordance("seat").frame.translation;
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    seat.yaw,
  );
  return AutoMovieMotionHumanObject.prop("chair", model, {
    at: AutoMovieGeometryVector3.subtract(
      seat.at,
      AutoMovieGeometryQuaternion.rotateVector(turn, edge),
    ),
    yaw: seat.yaw,
    fixed: true,
  });
}
