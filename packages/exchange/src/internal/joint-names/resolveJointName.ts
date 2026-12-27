import { normalizeJointKey } from "./normalizeJointKey";

/**
 * Makes a resolver from a node name to one of the requested joints.
 *
 * A requested joint's own name comes before what `jointOf` reads. By default
 * letter case and separators are ignored without stripping any tool prefix;
 * pass `canonicalize` for a naming convention that strips a prefix of its own.
 * The first of two requested names that agree after canonicalization is used.
 */
export function resolveJointName<Joint extends string>(
  joints: readonly Joint[],
  jointOf: (name: string) => string | undefined,
  canonicalize: (name: string) => string = normalizeJointKey,
): (name: string) => Joint | undefined {
  const direct: Map<string, Joint> = new Map();
  const requested: Map<string | undefined, Joint> = new Map();
  for (const joint of joints) {
    requested.set(joint, joint);
    const key: string = canonicalize(joint);
    if (!direct.has(key)) direct.set(key, joint);
  }
  return (name: string): Joint | undefined =>
    direct.get(canonicalize(name)) ?? requested.get(jointOf(name));
}
