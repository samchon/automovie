/** Compare each pair once, retaining every completed match of a shared left branch. */
export function comparePairs(): (
  left: object,
  right: object,
  compare: () => boolean,
) => boolean {
  const first = new Map<object, object | null>();
  let more: Map<object, Set<object>> | undefined;
  return (left, right, compare) => {
    const prior = first.get(left);
    if (prior === null) return false;
    if (prior === right || more?.get(left)?.has(right)) return true;
    first.set(left, null);
    if (!compare()) {
      if (prior === undefined) first.delete(left);
      else first.set(left, prior);
      return false;
    }
    first.set(left, prior ?? right);
    if (prior !== undefined) {
      more ??= new Map();
      const others = more.get(left);
      if (others) others.add(right);
      else more.set(left, new Set([right]));
    }
    return true;
  };
}
