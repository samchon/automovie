import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import type { ISkinSet } from "./ISkinSet";
import { WEIGHT_STEPS } from "./WEIGHT_STEPS";

/**
 * Admits every influence set of one skinned primitive.
 *
 * Sets count up from zero without a gap, each with joints and weights, and hold
 * four influences for each vertex.
 *
 * @reference Khronos glTF 2.0 specification, section 3.7.3.3 "Skinned Mesh
 *   Attributes".
 */
export function admitSkinSets(
  attributes: Record<string, unknown>,
  accessors: readonly unknown[],
  path: string,
): ISkinSet[] {
  const count: unknown = record(attributes.POSITION as number).count;
  function record(index: number): Record<string, unknown> {
    return object(accessors[index], `accessors[${index}]`);
  }
  const names: string[] = Object.keys(attributes).filter(
    (name: string): boolean => /^(?:JOINTS|WEIGHTS)_/u.test(name),
  );
  if (names.length === 0)
    throw new Error(`${path} belongs to a skin but has no JOINTS_0 and WEIGHTS_0.`);
  return Array.from(
    { length: Math.ceil(names.length / 2) },
    (_: unknown, set: number): ISkinSet => {
      const [joints, weights]: number[] = ["JOINTS", "WEIGHTS"].map(
        (kind: string): number => {
          const name: string = `${kind}_${set}`;
          integerIndex(
            attributes[name],
            accessors.length,
            `${path}.attributes.${name}`,
            true,
          );
          const { type, count: elements }: Record<string, unknown> = record(
            attributes[name] as number,
          );
          if (type !== "VEC4" || elements !== count)
            throw new Error(
              `${path}.attributes.${name} must be a VEC4 accessor with one element for each of the ${count as number} vertices.`,
            );
          return attributes[name] as number;
        },
      );
      const places: Record<string, unknown> = record(joints!);
      if (
        (places.componentType !== 5121 && places.componentType !== 5123) ||
        places.normalized === true
      )
        throw new Error(
          `${path}.attributes.JOINTS_${set} must hold unsigned bytes or shorts.`,
        );
      const stored: Record<string, unknown> = record(weights!);
      const step: number | undefined = WEIGHT_STEPS.get(stored.componentType);
      if (
        step === undefined ||
        (stored.componentType !== 5126 && stored.normalized !== true)
      )
        throw new Error(
          `${path}.attributes.WEIGHTS_${set} must hold floats or normalized unsigned bytes or shorts.`,
        );
      return { joints: joints!, weights: weights!, step };
    },
  );
}
