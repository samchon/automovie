/**
 * A bone's name on the other side, by its name alone.
 */
export function otherSide(bone: string): string {
  return bone.startsWith("left")
    ? `right${bone.slice(4)}`
    : bone.startsWith("right")
      ? `left${bone.slice(5)}`
      : bone;
}
