/*
 * Adapt a scalar ground height or preserve a supplied ground callback.
 */
export function groundFunction(
  ground: number | ((x: number, z: number) => number),
): (x: number, z: number) => number {
  return typeof ground === "number" ? (): number => ground : ground;
}
