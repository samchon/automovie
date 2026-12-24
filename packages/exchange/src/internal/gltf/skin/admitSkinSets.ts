import { ImportFault } from "../../fault/ImportFault";
import { accessorAt } from "../accessor/accessorAt";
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
  const count: unknown = accessorAt(
    accessors,
    attributes.POSITION,
    `${path}.attributes.POSITION`,
  ).count;
  const names: string[] = Object.keys(attributes).filter(
    (name: string): boolean => /^(?:JOINTS|WEIGHTS)_/u.test(name),
  );
  if (names.length === 0)
    throw new ImportFault(path, "It belongs to a skin but has no JOINTS_0 and WEIGHTS_0.");

  /** Opens one of the two accessors, which hold four values for each vertex. */
  function open(name: string): Record<string, unknown> {
    const at: string = `${path}.attributes.${name}`;
    const accessor: Record<string, unknown> = accessorAt(
      accessors,
      attributes[name],
      at,
    );
    if (accessor.type !== "VEC4" || accessor.count !== count)
      throw new ImportFault(
        at,
        `It must be a VEC4 accessor with one element for each of the ${count as number} vertices.`,
      );
    return accessor;
  }
  return Array.from(
    { length: Math.ceil(names.length / 2) },
    (_: unknown, set: number): ISkinSet => {
      const places: Record<string, unknown> = open(`JOINTS_${set}`);
      const stored: Record<string, unknown> = open(`WEIGHTS_${set}`);
      if (
        (places.componentType !== 5121 && places.componentType !== 5123) ||
        places.normalized === true
      )
        throw new ImportFault(
          `${path}.attributes.JOINTS_${set}`,
          "It must hold unsigned bytes or shorts.",
        );
      const step: number | undefined = WEIGHT_STEPS.get(stored.componentType);
      if (
        step === undefined ||
        (stored.componentType !== 5126 && stored.normalized !== true)
      )
        throw new ImportFault(
          `${path}.attributes.WEIGHTS_${set}`,
          "It must hold floats or normalized unsigned bytes or shorts.",
        );
      return {
        joints: attributes[`JOINTS_${set}`] as number,
        weights: attributes[`WEIGHTS_${set}`] as number,
        step,
      };
    },
  );
}
