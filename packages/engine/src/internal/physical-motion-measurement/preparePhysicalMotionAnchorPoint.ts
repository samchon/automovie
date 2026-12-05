import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ITaggedPhysicalMotionAnchor } from "./ITaggedPhysicalMotionAnchor";
import { tagPhysicalMotionAnchor } from "./tagPhysicalMotionAnchor";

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
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(other.position, frame.position),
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
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame.position,
        from.position,
      );
      const length: number = AutoMovieEngineVector3.length(delta);
      if (length <= 0) throw new Error("Degenerate motion audit ray");
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineVector3.scale(delta, distance / length),
      );
    };
  }
  const { localPoint } = source;
  return localPoint
    ? (states): IAutoMovieVector3 => {
        const frame: IAutoMoviePhysicalSegmentState = carrier(states);
        return AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            localPoint,
          ),
        );
      }
    : (states): IAutoMovieVector3 => carrier(states).position;
}
