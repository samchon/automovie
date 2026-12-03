import type {
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContactGripProps,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineViolationCollector } from "../AutoMovieEngineViolationCollector";
import { localPosition } from "./localPosition";
import { validateFrame } from "./validateFrame";

/*
 * Measure a grip sample: express the prop's frame in the hand's frame, then
 * compare its distance and shortest rotation from the expected relative frame
 * with the limits, in metres and radians.
 */
export function measureGrip(
  props: IAutoMoviePlacedContactGripProps,
  sample: IAutoMoviePlacedContact.IGripSample,
): IAutoMoviePlacedContact.IResult {
  const { path, maxDistance, maxAngle } = props;
  const collector: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  validateFrame(sample.hand, `${path}.hand`, "grip socket", collector);
  validateFrame(sample.prop, `${path}.prop`, "held prop", collector);
  validateFrame(
    sample.expected,
    `${path}.expected`,
    "expected grip offset",
    collector,
  );
  collector.range(
    `${path}.maxDistance`,
    maxDistance,
    0,
    Infinity,
    "grip separation limit",
  );
  collector.range(`${path}.maxAngle`, maxAngle, 0, Math.PI, "grip angle limit");
  if (collector.items.length !== 0)
    return { success: false, type: "invalid", violations: collector.items };

  const inverseHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    sample.hand.rotation,
  );
  const position: IAutoMovieVector3 = localPosition(
    sample.prop.position,
    sample.hand.position,
    inverseHand,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    inverseHand,
    sample.prop.rotation,
  );
  const distance: number = AutoMovieEngineVector3.distance(
    position,
    sample.expected.position,
  );
  const angle: number = AutoMovieEngineQuaternion.angle(
    rotation,
    sample.expected.rotation,
  );
  if (Math.abs(distance) === Infinity || Math.abs(angle) === Infinity) {
    collector.range(
      `${path}.distance`,
      distance,
      0,
      Number.MAX_VALUE,
      "grip separation in metres",
    );
    collector.range(
      `${path}.angle`,
      angle,
      0,
      Math.PI,
      "grip angle in radians",
    );
    return { success: false, type: "invalid", violations: collector.items };
  }
  collector.range(
    `${path}.distance`,
    distance,
    0,
    maxDistance,
    "grip separation in metres",
  );
  collector.range(`${path}.angle`, angle, 0, maxAngle, "grip angle in radians");
  return {
    success: true,
    kind: "grip",
    distance,
    angle,
    violations: collector.items,
  };
}
