import { normalizeImportedBoneName } from "../gltf/rig/normalizeImportedBoneName";

/**
 * Makes a resolver from a node name to one of the requested joints.
 *
 * A requested joint's own name comes before what `jointOf` reads. Letter case,
 * separators and a Mixamo prefix are ignored in the comparison. The first of two
 * requested names that then agree is used.
 */
export function resolveJointName<Joint extends string>(
  joints: readonly Joint[],
  jointOf: (name: string) => string | undefined,
): (name: string) => Joint | undefined {
  const direct: Map<string, Joint> = new Map();
  const requested: Map<string | undefined, Joint> = new Map();
  for (const joint of joints) {
    requested.set(joint, joint);
    const key: string = normalizeImportedBoneName(joint);
    if (!direct.has(key)) direct.set(key, joint);
  }
  return (name: string): Joint | undefined =>
    direct.get(normalizeImportedBoneName(name)) ?? requested.get(jointOf(name));
}
