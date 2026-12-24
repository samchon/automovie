import { MIDLINE } from "./MIDLINE";
import type { MirrorRow } from "./MirrorRow";
import { isPlaced } from "./isPlaced";
import { negateQuantity } from "./negateQuantity";
import { reflectEffectorAxis } from "./reflectEffectorAxis";
import { reflectMeasure } from "./reflectMeasure";

/** The signed fields of a repeated stroke. */
export const STROKE_SIGNS: MirrorRow = {
  angle: (value, { type }) => type === "twist" ? negateQuantity(value) : value,
  axis: reflectEffectorAxis,
  along: (value, { goal }, { performer }) =>
    isPlaced(goal, performer)
      ? value
      : (reflectMeasure("vector", value) ?? value),
  abduction: (value, { bones }) =>
    Array.isArray(bones) && bones.every((bone) => MIDLINE.has(bone as string))
      ? negateQuantity(value)
      : value,
};
