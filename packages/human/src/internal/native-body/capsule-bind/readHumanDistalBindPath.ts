/**
 * Follow the skin path from its last articulated joint through the distal
 * landmarks. A capsule needs at least one point beyond the joint.
 */
export function readHumanDistalBindPath(
  path: readonly string[],
  joints: readonly string[],
): string[] {
  const joint: string | undefined = joints.at(-1);
  const start: number = joint === undefined ? -1 : path.lastIndexOf(joint);
  if (start < 0 || start + 1 >= path.length)
    throw new Error("Missing distal span at joint " + joint);
  return path.slice(start);
}
