import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITaggedPhysicalMotionAnchor } from "./ITaggedPhysicalMotionAnchor";
import { tagPhysicalMotionAnchor } from "./tagPhysicalMotionAnchor";
import { add as addVector3 } from "../vectors/vector3/add";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Bind a local, ray or blended witness to the displayed body frames. */
export function preparePhysicalMotionAnchorPoint(
  anchor: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
): (
  states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
) => IAutoMovieVector3 {
  const { bone } = anchor;
  const source: ITaggedPhysicalMotionAnchor =
    tagPhysicalMotionAnchor(anchor);
  function carrier(
    states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
  ): IAutoMoviePhysicalSegmentState {
    const frame: IAutoMoviePhysicalSegmentState | undefined = states[bone];
    if (!frame) throw new Error(`Motion audit point missing: ${bone}`);
    return frame;
  }
  if (source.type === "blend") {
    const { other: name, weight } = source.blend;
    const outside: boolean = weight < 0 || weight > 1;
    return (states): IAutoMovieVector3 => {
      const frame: IAutoMoviePhysicalSegmentState = carrier(states);
      const other: IAutoMoviePhysicalSegmentState | undefined =
        states[name];
      if (!other || outside)
        throw new Error("Invalid motion audit blended point");
      return addVector3(
        frame.position,
        scaleVector3(
          subtractVector3(other.position, frame.position),
          weight,
        ),
      );
    };
  }
  if (source.type === "ray") {
    const { from: name, distance } = source.ray;
    return (states): IAutoMovieVector3 => {
      const frame: IAutoMoviePhysicalSegmentState = carrier(states);
      const from: IAutoMoviePhysicalSegmentState | undefined =
        states[name];
      if (!from || distance < 0)
        throw new Error("Invalid motion audit ray");
      const delta: IAutoMovieVector3 = subtractVector3(
        frame.position,
        from.position,
      );
      const length: number = lengthVector3(delta);
      if (length <= 0) throw new Error("Degenerate motion audit ray");
      return addVector3(
        frame.position,
        scaleVector3(delta, distance / length),
      );
    };
  }
  const { localPoint } = source;
  return localPoint
    ? (states): IAutoMovieVector3 => {
        const frame: IAutoMoviePhysicalSegmentState = carrier(states);
        return addVector3(
          frame.position,
          rotateVectorQuaternion(
            frame.rotation,
            localPoint,
          ),
        );
      }
    : (states): IAutoMovieVector3 => carrier(states).position;
}
