import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import type { IArmFitField } from "../arm-pose-planning/IArmFitField";

/**
 * Capture the input data an arm trajectory compares at successive knots.
 * Field and list order are preserved. Callbacks carry no sampled data.
 */
export function captureHumanArmFitInput(
  input:
    | IAutoMovieMotionHumanPosture
    | IAutoMovieMotionContactFreedom
    | readonly unknown[],
): ArmFitInput {
  return capture(input)!;
}

/**
 * Capture each sampled value. Absent data is omitted from records and
 * occupies an empty place in lists. The hold comparison treats nonfinite
 * components as empty data.
 */
function capture(value: unknown): ArmFitInput | undefined {
  if (value === null) return null;
  switch (typeof value) {
    case "boolean":
    case "string":
      return value;
    case "number":
      return Number.isFinite(value) ? value : null;
    case "object": {
      if (Array.isArray(value)) {
        const length: number = value.length;
        const entries: ArmFitInput[] = [];
        for (let i: number = 0; i < length; ++i)
          entries.push(capture(value[i]) ?? null);
        return { type: "list", entries };
      }
      const record: Readonly<Record<string, unknown>> = value as Readonly<
        Record<string, unknown>
      >;
      const entries: IArmFitField[] = [];
      for (const name of Object.keys(record)) {
        const sample: ArmFitInput | undefined = capture(record[name]);
        if (sample !== undefined) entries.push({ name, value: sample });
      }
      return { type: "record", entries };
    }
    case "bigint":
    case "function":
    case "symbol":
    case "undefined":
      return undefined;
  }
}
