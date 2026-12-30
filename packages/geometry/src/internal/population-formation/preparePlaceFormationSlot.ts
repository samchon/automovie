import type {
  IAutoMovieFormationMotionState,
  IAutoMovieFormationSlotPlacement,
  IAutoMoviePlaceFormationSlot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { UP } from "../vectors/vector3/UP";
import { prepareFormationFrame } from "./prepareFormationFrame";
import { prepareFormationTurn } from "./prepareFormationTurn";

export function preparePlaceFormationSlot(
  anchor: IAutoMovieVector3,
  baseFacingDeg: number,
): (
  unit: IAutoMovieFormationMotionState,
) => (
  props: Omit<IAutoMoviePlaceFormationSlot.IProps, "anchor" | "baseFacingDeg" | "unit">,
) => IAutoMovieFormationSlotPlacement {
  const place = prepareFormationFrame(anchor, baseFacingDeg);
  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const multiply = AutoMovieGeometryQuaternion.multiply;
  return (unit) => {
    const frame = place.at(unit);
    const turn: IAutoMovieQuaternion = prepareFormationTurn(unit, yaw);
    return (props): IAutoMovieFormationSlotPlacement => {
      const placed = frame.point(place.local(props.position));
      const offset = frame.offset(props.member.offset);
      const heading: IAutoMovieQuaternion = multiply(
        multiply(turn, props.rotation ?? yaw(props.facingDeg)),
        yaw(props.member.facingOffsetDeg),
      );
      return {
        present: props.member.present,
        position: {
          x: placed.x + offset.x,
          y: placed.y + offset.y,
          z: placed.z + offset.z,
        },
        facingDeg:
          props.facingDeg + unit.facingOffsetDeg + props.member.facingOffsetDeg,
        rotation:
          props.member.tilt === undefined
            ? heading
            : multiply(heading, props.member.tilt),
      };
    };
  };
}
