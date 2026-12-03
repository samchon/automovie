import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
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

/*
 * Compare two sampled inputs in their original field order. A re-laid knot
 * has no input and cannot supply a fit for an unchanged posture.
 */
export function sameHumanArmFitInput(
  first: ArmFitInput,
  second: ArmFitInput | undefined,
): boolean {
  if (first === second) return true;
  if (
    first === null ||
    typeof first !== "object" ||
    second === null ||
    typeof second !== "object" ||
    first.type !== second.type ||
    first.entries.length !== second.entries.length
  )
    return false;
  if (first.type === "list" && second.type === "list")
    return first.entries.every((value: ArmFitInput, i: number): boolean =>
      sameHumanArmFitInput(value, second.entries[i]),
    );
  if (first.type === "record" && second.type === "record")
    return first.entries.every(
      ({ name, value }: IArmFitField, i: number): boolean => {
        const other: IArmFitField = second.entries[i]!;
        return name === other.name && sameHumanArmFitInput(value, other.value);
      },
    );
  return false;
}

/*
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
    default:
      return undefined;
  }
}

type ArmFitInput =
  | null
  | boolean
  | string
  | number
  | IArmFitList
  | IArmFitRecord;

interface IArmFitList {
  readonly type: "list";
  readonly entries: readonly ArmFitInput[];
}

interface IArmFitRecord {
  readonly type: "record";
  readonly entries: readonly IArmFitField[];
}

interface IArmFitField {
  readonly name: string;
  readonly value: ArmFitInput;
}
