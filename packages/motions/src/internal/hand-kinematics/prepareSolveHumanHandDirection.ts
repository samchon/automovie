import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandDirectionSource,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHandAxes } from "./IHumanHandAxes";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { readHumanHandAxes } from "./readHumanHandAxes";

/**
 * The world unit vector of a named direction for a hand of a performer heading
 * `yaw`.
 * Parameter side: The acting hand, which `out` and `in` mirror by.
 * Parameter input: The direction, on any rung.
 * Returns: The reader of the unit vector, world frame, from the performer's
 * heading, degrees about +Y.
 * When a between joins opposite axes or its share lies outside
 * [0, 1], when explicit components are all zero, or when an explicit source
 * is empty.
 */
export function prepareSolveHumanHandDirection(
  side: AutoMovieHumanSide,
  input: IAutoMovieMotionHumanHand.Direction,
): (yaw: number) => IAutoMovieVector3 {
  try {
    const unit: IAutoMovieVector3 = unitOf(side, input);
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return (yaw: number): IAutoMovieVector3 =>
      prepareHumanFramePoint({ origin, yaw })(unit);
  } catch (refused) {
    return (): IAutoMovieVector3 => {
      throw refused;
    };
  }
}

/**
 * The direction's unit vector on the hand's own axes.
 */
function unitOf(
  side: AutoMovieHumanSide,
  input: IAutoMovieMotionHumanHand.Direction,
): IAutoMovieVector3 {
  const direction: IAutoMovieMotionHumanHandDirectionSource = sourceOf(input);
  const named: IHumanHandAxes = readHumanHandAxes(side);
  let local: IAutoMovieVector3;
  if (direction.type === "axis") local = named[direction.axis];
  else if (direction.type === "between") {
    if (direction.share < 0 || direction.share > 1)
      throw new Error("A between share lies in [0, 1]");
    const a: IAutoMovieVector3 = named[direction.between[0]];
    const b: IAutoMovieVector3 = named[direction.between[1]];
    if (AutoMovieEngineVector3.dot(a, b) < -0.5)
      throw new Error("A direction between opposite axes is undefined");
    local = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(a, 1 - direction.share),
      AutoMovieEngineVector3.scale(b, direction.share),
    );
  } else {
    if (direction.source.trim() === "")
      throw new Error("An explicit direction states its source");
    local = {
      x: named.out.x * direction.explicit.out,
      y: direction.explicit.up,
      z: direction.explicit.forward,
    };
    if (AutoMovieEngineVector3.length(local) <= 1e-9)
      throw new Error("An explicit direction has a length");
  }
  return direction.type === "axis"
    ? local
    : AutoMovieEngineVector3.normalize(local);
}

/**
 * The tagged source of a direction. An axis name is the shorthand of the axis
 * form, and the untagged geometries predate the tag; the type gives each saved
 * form the other's fields as `never`, so its own field tells them apart.
 */
function sourceOf(
  direction: IAutoMovieMotionHumanHand.Direction,
): IAutoMovieMotionHumanHandDirectionSource {
  if (typeof direction === "string") return { type: "axis", axis: direction };
  if (direction.type !== undefined) return direction;
  return direction.explicit === undefined
    ? { type: "between", between: direction.between, share: direction.share }
    : {
        type: "explicit",
        explicit: direction.explicit,
        source: direction.source,
      };
}
