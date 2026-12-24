import { isRecord } from "./isRecord";
import { reflectMeasure } from "./reflectMeasure";

/**
 * Reflect a traced path in its frame. A circle opens at the mirrored angle and
 * runs the other way. Undefined for a value that is no traced path.
 */
export function reflectTrace(
  path: unknown,
): Readonly<Record<string, unknown>> | undefined {
  if (!isRecord(path)) return undefined;
  if (path.type === "circle") {
    const turns: unknown = path.turns ?? 1;
    return {
      ...path,
      ...(typeof path.start === "number" ? { start: 180 - path.start } : {}),
      turns: typeof turns === "number"
        ? 0 - turns
        : {
            ...(turns as Readonly<Record<string, unknown>>),
            share: 0 - ((turns as { share?: number }).share ?? 1),
          },
    };
  }
  if (path.type !== "polyline" && path.type !== "rebound") return undefined;
  return {
    ...path,
    points: (path.points as readonly unknown[]).map((point) =>
      reflectMeasure("vector", point),
    ),
    ...(path.type === "rebound" ? { from: reflectMeasure("vector", path.from) } : {}),
  };
}
