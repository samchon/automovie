import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import { meetRound } from "../surface-touch/meetRound";
import { standTouch } from "../surface-touch/standTouch";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { compareFrames } from "./compareFrames";
import { offsetMoved } from "./offsetMoved";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * The distance of a surface from the one under it, with its change.
 *
 * The point of touch also wanders over both when they turn. It wanders square to the normal,
 * so that has no part in the first order. What is left is the speed along the normal with
 * which the bodies' own points there part.
 */
export function heightOver(
  plane: IMovedFrame,
  frame: IMovedFrame,
  { over, touch }: Pick<ISurfacesAsk.IHeight, "over" | "touch">,
): IComparison {
  const at: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(plane.at)(
    frame.at,
  );
  const { distance, arm, up }: IRoundTouch = meetRound(
    touch && standTouch(touch, plane.at),
    over,
    at,
  );
  const point: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(at.rotation),
    arm,
  );
  const { change, drifts } = compareFrames(
    plane,
    offsetMoved(frame, point, STILL),
    null,
  );
  const [x, y, z] = change;
  return {
    value: Float64Array.of(distance),
    change: [
      y!.map(
        (one: number, column: number): number => up.x * x![column]! + up.y * one + up.z * z![column]!,
      ),
    ],
    drifts,
  };
}
