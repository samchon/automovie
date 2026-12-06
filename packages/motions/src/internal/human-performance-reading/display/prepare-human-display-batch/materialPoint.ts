import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanContactWindow, IAutoMovieRigidTransform } from "@automovie/interface";
import type { ContactPoint } from "../ContactPoint";
import { worldPoint } from "../../worldPoint";

export function materialPoint(
  material: IAutoMovieMotionHumanContactWindow.IMaterial,
  frame: IAutoMovieRigidTransform,
): ContactPoint {
  return {
    geometry: {
      type: "normal",
      point: worldPoint(frame, material.point),
      normal: AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        material.normal,
      ),
    },
  };
}
