import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { readAccessor } from "../accessor/readAccessor";
import { object } from "../properties/object";
import { QUATERNION_LENGTH_TOLERANCE } from "../scene/QUATERNION_LENGTH_TOLERANCE";
import { quaternionLength } from "../scene/quaternionLength";
import { ANIMATION_OUTPUTS } from "./ANIMATION_OUTPUTS";
import type { IAnimationOutput } from "./IAnimationOutput";
import type { IReadAnimationValuesProps } from "./IReadAnimationValuesProps";

/**
 * Reads one sampler's output as numbers, a cubic key as in-tangent, value and
 * out-tangent.
 *
 * A linear or stepped rotation key is brought to unit length. A cubic one stays as
 * stored, because its tangents share its scale. A length that storage does not
 * explain gives one finding, at the key that misses most.
 *
 * @reference Khronos glTF 2.0 specification, section 3.11 "Animations" and
 *   appendix C "Animation Sampler Interpolation Modes".
 */
export function readAnimationValues(props: IReadAnimationValuesProps): number[] {
  const { source, path, property, keyframes }: IReadAnimationValuesProps = props;
  const accessor: Record<string, unknown> = object(
    source.accessors[props.accessor],
    `accessors[${props.accessor}]`,
  );
  const { type, normalized }: IAnimationOutput = ANIMATION_OUTPUTS[property];
  const component: number = accessor.componentType as number;
  if (
    accessor.type !== type ||
    (component !== 5126 &&
      (!normalized || accessor.normalized !== true || component > 5123))
  )
    throw new Error(
      `${path} must be a float ${normalized ? "or normalized 8-bit or 16-bit " : ""}${type} accessor.`,
    );
  const cubic: boolean = props.interpolation === "cubicspline";
  const count: number = accessor.count as number;
  const groups: number = keyframes * (cubic ? 3 : 1);
  const each: number | null = property === "weights" ? props.morphs : 1;
  if (
    each === null
      ? accessor.bufferView === undefined || count % groups !== 0
      : count !== groups * each
  )
    throw new Error(
      `${path} holds ${count} elements, but ${keyframes} ${property} keys need ${each === null ? `a stored multiple of ${groups}` : groups * each}.`,
    );
  const values: number[] = Array.from(readAccessor(source, props.accessor));
  if (property !== "rotation") return values;
  let farthest: number = QUATERNION_LENGTH_TOLERANCE;
  let finding: IAutoMovieGltfInspection.IFinding | null = null;
  for (let key: number = 0; key < keyframes; ++key) {
    const at: number = (cubic ? key * 3 + 1 : key) * 4;
    const length: number = quaternionLength(values, at, `${path} key ${key}`);
    const miss: number = Math.abs(length - 1);
    if (miss > farthest) {
      farthest = miss;
      finding = {
        path: `${path} key ${key}`,
        reason: `The quaternion has the length ${length}.`,
      };
    }
    if (!cubic)
      for (let axis: number = 0; axis < 4; ++axis) values[at + axis]! /= length;
  }
  if (finding !== null) props.findings.push(finding);
  return values;
}
