import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryRotationOperations } from "../../../operations/AutoMovieGeometryRotationOperations";
import { nestedPointRounding } from "../../scalar-arithmetic/nestedPointRounding";
import type { ITwoBoneProps } from "./ITwoBoneProps";
import type { ITwoBoneSource } from "./ITwoBoneSource";

const prepareShortestArcFrom = AutoMovieGeometryRotationOperations.prepareShortestArcFrom;
const inverse = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const distance = AutoMovieGeometryVector3.distance;
const normalize = AutoMovieGeometryVector3.normalize;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Read a two-bone source's fixed lengths, inverses and aims.
 *
 * Null for a degenerate segment, checked before rest directions or any target
 * is read, as in the direct solve.
 */
export function readTwoBoneSource(
  props: Pick<ITwoBoneProps, "upper" | "lower" | "end">,
): ITwoBoneSource | null {
  const root: IAutoMovieVector3 = props.upper.worldPosition;
  const mid: IAutoMovieVector3 = props.lower.worldPosition;

  const l1: number = distance(mid, root);
  const l2: number = distance(props.end, mid);
  const rounding: number = nestedPointRounding(root, mid, props.end);
  if (l1 <= rounding || l2 <= rounding) return null;
  const restUpperDir: IAutoMovieVector3 = normalize(subtract(mid, root));
  const restForeDir: IAutoMovieVector3 = normalize(subtract(props.end, mid));
  const lowerInverse: IAutoMovieQuaternion = inverse(props.lower.worldRotation);
  const localFore: IAutoMovieVector3 = rotateVector(lowerInverse, restForeDir);
  return {
    frames: props,
    root,
    l1,
    l2,
    upperInverse: inverse(props.upper.worldRotation),
    lowerInverse,
    aimUpper: prepareShortestArcFrom(restUpperDir),
    aimLower: prepareShortestArcFrom(localFore),
  };
}
