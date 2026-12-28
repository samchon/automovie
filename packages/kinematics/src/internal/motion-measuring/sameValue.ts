/** Whether two plain values are equal in all their members. One that is `undefined` counts as absent. */
export function sameValue(a: unknown, b: unknown): boolean {
  const stack: [unknown, unknown][] = [[a, b]];
  const indexed = (v: object): v is ArrayLike<unknown> =>
    ArrayBuffer.isView(v) && "length" in v;
  const read = (value: object, key: string): unknown =>
    (value as Readonly<Record<string, unknown>>)[key];
  while (stack.length > 0) {
    const [left, right] = stack.pop()!;
    if (Object.is(left, right)) continue;
    if (
      typeof left !== "object" ||
      typeof right !== "object" ||
      left === null ||
      right === null
    )
      return false;
    // A freshly owned buffer may have the same values in a different
    // allocation. Compare the view itself without enumerating its keys.
    if (ArrayBuffer.isView(left) || ArrayBuffer.isView(right)) {
      if (
        !indexed(left) ||
        !indexed(right) ||
        left.constructor !== right.constructor ||
        left.length !== right.length
      )
        return false;
      for (let i = 0; i < left.length; ++i)
        if (!Object.is(left[i], right[i])) return false;
      continue;
    }
    if (Array.isArray(left) || Array.isArray(right)) {
      if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length)
        return false;
      for (let i = left.length - 1; i >= 0; --i)
        stack.push([left[i], right[i]]);
      continue;
    }
    const keysA = Object.keys(left);
    const keysB = Object.keys(right);
    for (let i = 0; i < keysA.length; ++i) {
      const key = keysA[i]!;
      stack.push([read(left, key), read(right, key)]);
    }
    for (let i = 0; i < keysB.length; ++i) {
      const key = keysB[i]!;
      if (!Object.prototype.hasOwnProperty.call(left, key))
        stack.push([undefined, read(right, key)]);
    }
  }
  return true;
}
