/** Run an act and count how often it asks one function of `Math`. */
export function countMath<T>(
  name: "imul" | "sqrt",
  act: () => T,
): { readonly value: T; readonly calls: number } {
  const own: (...values: number[]) => number = Math[name] as (...values: number[]) => number;
  let calls: number = 0;
  Math[name] = (...values: number[]): number => {
    ++calls;
    return own(...values);
  };
  try {
    const value: T = act();
    return { value, calls };
  } finally {
    Math[name] = own;
  }
}
