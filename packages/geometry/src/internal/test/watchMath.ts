/**
 * Run an act and list what it asked one function of `Math`, call by call.
 *
 * A step of an algorithm that asks the host once is counted here without a counter in it.
 */
export function watchMath(
  name: "ceil" | "floor" | "max" | "trunc",
  act: () => void,
): readonly (readonly number[])[] {
  const own: (...values: number[]) => number = Math[name];
  const calls: number[][] = [];
  Math[name] = (...values: number[]): number => {
    calls.push(values);
    return own(...values);
  };
  try {
    act();
  } finally {
    Math[name] = own;
  }
  return calls;
}
