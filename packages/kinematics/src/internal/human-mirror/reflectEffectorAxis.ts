import { isRecord } from "./isRecord";
import { reflectMeasure } from "./reflectMeasure";

/** Reflect a direction in the effector's own axes. The axes of a held or worn prop stay. */
export function reflectEffectorAxis(
  value: unknown,
  { effector }: Readonly<Record<string, unknown>>,
): unknown {
  return isRecord(effector) && (effector.type === "held" || effector.type === "worn")
    ? value
    : (reflectMeasure("vector", value) ?? value);
}
