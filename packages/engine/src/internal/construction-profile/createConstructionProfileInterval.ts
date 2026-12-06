/** Whether an interval increases, refusing overflow and collapsed clocks. */
export function createConstructionProfileInterval(value: readonly [number, number]): boolean {
  const width: number = value[1] - value[0];
  // Detects overflow of this code's own subtraction, not an invalid input.
  return width > 0 && width !== Infinity;
}
