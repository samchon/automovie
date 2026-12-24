import type { IPerformanceCall } from "../performance/IPerformanceCall";

export function peerParameters(
  { action, program }: IPerformanceCall,
): Readonly<Record<string, number>> {
  const values: Record<string, number> = Object.create(null);
  for (const parameter of program.parameters) {
    if (parameter.type !== "seconds" || parameter.clock !== "duration")
      continue;
    const bound: typeof action.bindings[number] | undefined =
      action.bindings.find((item) => item.name === parameter.name);
    const value: number | undefined = !bound
      ? parameter.default
      : bound.type === "seconds"
        ? bound.value
        : undefined;
    if (value !== undefined && value > -Infinity && value < Infinity &&
        value >= (parameter.minimum ??
          -Infinity) && value <= (parameter.maximum ??
          Infinity))
      values[parameter.name] = value;
  }
  return values;
}
