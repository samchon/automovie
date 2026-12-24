import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/**
 * Name every measure of the right side that differs from the left one, for which
 * the left one is drawn.
 *
 * The skin is stored in single precision. Two measures within one of its steps
 * are the same measure, computed twice.
 */
export function noteHumanSides(
  { body, head, extremities }: Pick<IAutoMovieHumanParameters, "body" | "head" | "extremities">,
): IAutoMovieConstructionDiagnostic[] {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const compare = (node: string, left: unknown, right: unknown): void => {
    if (isRecord(left) && isRecord(right)) {
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)]))
        compare(`${node}.${key}`, left[key], right[key]);
    } else if (!isSame(left, right)) notes.push({
      node, contract: "a skin that follows each side",
      detail: `The skin takes the left side for both: ${JSON.stringify(left) ?? "none"} and not ${JSON.stringify(right) ?? "none"}.`,
    });
  };
  const walk = (node: string, value: unknown): void => {
    if (!isRecord(value)) return;
    if ("left" in value && "right" in value)
      compare(node, value.left, value.right);
    else for (const [key, child] of Object.entries(value))
      walk(`${node}.${key}`, child);
  };
  for (const [name, group] of Object.entries({ body, head, extremities }))
    walk(name, group);
  return notes;
}

/** The distance from one to the next number in single precision. */
const STEP: number = 1 / 0x800000;

function isSame(left: unknown, right: unknown): boolean {
  return left === right ||
    typeof left === "number" && typeof right === "number" &&
      Math.abs(left - right) <= STEP * Math.max(Math.abs(left), Math.abs(right));
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}
