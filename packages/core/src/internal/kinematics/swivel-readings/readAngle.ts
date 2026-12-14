import type { ISwivelJointRead } from "./ISwivelJointRead";
import type { SwivelReadInput } from "./SwivelReadInput";

/**
 * Tag an untagged reading at the public read boundary.
 *
 * The fitted producer emits the tagged form; an untagged one is read by its
 * sine field.
 */
export function readAngle(
  input: SwivelReadInput,
): ISwivelJointRead {
  if (input.type !== undefined) return input;
  return input.sine !== undefined
    ? { type: "middle", sine: input.sine }
    : { type: "outer", x: input.x, y: input.y, turn: input.turn };
}
