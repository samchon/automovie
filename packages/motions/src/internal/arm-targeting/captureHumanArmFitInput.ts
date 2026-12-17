import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import type { IArmFitField } from "../arm-pose-planning/IArmFitField";

/**
 * Capture the input data an arm trajectory compares at successive knots.
 *
 * Visit every live field even when the law reuses a mutable object. Keep
 * equal subtrees of the preceding immutable snapshot in their original
 * order. An unchanged sample returns that snapshot itself.
 */
export function captureHumanArmFitInput(
  input:
    | IAutoMovieMotionHumanPosture
    | IAutoMovieMotionContactFreedom
    | readonly unknown[],
  previous?: ArmFitInput,
): ArmFitInput {
  return capture(input, previous)!;
}

/**
 * Capture each sampled value. Absent data is omitted from records and
 * occupies an empty place in lists. The hold comparison treats nonfinite
 * components as empty data.
 */
function capture(
  value: unknown,
  previous?: ArmFitInput,
): ArmFitInput | undefined {
  if (value === null) return null;
  switch (typeof value) {
    case "boolean":
    case "string":
      return value;
    case "number":
      return Number.isFinite(value) ? value : null;
    case "object": {
      const prior: Extract<ArmFitInput, object> | undefined =
        previous !== null && typeof previous === "object"
          ? previous
          : undefined;
      if (Array.isArray(value)) {
        const length: number = value.length;
        const list: readonly ArmFitInput[] | undefined =
          prior?.type === "list" ? prior.entries : undefined;
        let entries: ArmFitInput[] | undefined;
        for (let i: number = 0; i < length; ++i) {
          const before: ArmFitInput | undefined = list?.[i];
          const sample: ArmFitInput = capture(value[i], before) ?? null;
          if (entries === undefined && sample === before) continue;
          entries ??= list?.slice(0, i) ?? [];
          entries.push(sample);
        }
        if (entries === undefined && list?.length === length) return prior;
        return {
          type: "list",
          entries: entries ?? list?.slice(0, length) ?? [],
        };
      }
      const record: Readonly<Record<string, unknown>> = value as Readonly<
        Record<string, unknown>
      >;
      const fields: readonly IArmFitField[] | undefined =
        prior?.type === "record" ? prior.entries : undefined;
      let entries: IArmFitField[] | undefined;
      let index: number = 0;
      for (const name of Object.keys(record)) {
        const before: IArmFitField | undefined = fields?.[index];
        const sample: ArmFitInput | undefined =
          capture(
            record[name],
            before?.name === name ? before.value : undefined,
          );
        if (sample === undefined) continue;
        if (before?.name === name && sample === before.value)
          entries?.push(before);
        else {
          entries ??= fields?.slice(0, index) ?? [];
          entries.push({ name, value: sample });
        }
        ++index;
      }
      if (entries === undefined && fields?.length === index) return prior;
      return {
        type: "record",
        entries: entries ?? fields?.slice(0, index) ?? [],
      };
    }
    case "bigint":
    case "function":
    case "symbol":
    case "undefined":
      return undefined;
  }
}
