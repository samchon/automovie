import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Compare an expanded declaration name or course with a published part name. */
export function showsPart(
  { repeats, mirrors }: Pick<IAutoMovieModelDeclaration, "repeats" | "mirrors">,
  declared: string,
  compiled: string | null,
  dimensions: Readonly<Partial<Record<string, number>>> = {},
): boolean {
  if (compiled === null) return false;
  let source: string = declared;
  for (let i = (mirrors?.length ?? 0) - 1; i >= 0; --i)
    for (const [from, to] of Object.entries(mirrors![i]!.pairs))
      if (to === source) source = from;
  const row = repeats?.find(({ parts }) => (parts as readonly string[] | undefined)?.includes(source));
  if (!row) return compiled === declared;
  const prefix = declared + (row.separator ?? "-");
  const tail = row.tail ?? "";
  if (!compiled.startsWith(prefix) || !compiled.endsWith(tail)) return false;
  const number = compiled.slice(prefix.length, compiled.length - tail.length);
  if (!/^(0|[1-9][0-9]*)$/.test(number)) return false;
  const value = Number(number);
  if (!Number.isSafeInteger(value)) return false;
  const bound = (item: IAutoMovieModelDeclaration.IExpression<string> | undefined): number | undefined => {
    if (item === undefined) return undefined;
    if (typeof item === "number") return item;
    const values = Object.fromEntries(Object.entries(dimensions)
      .filter((entry): entry is [string, number] => entry[1] !== undefined));
    const result = AutoMovieGeometryModel.evaluatePartExpression(item, values, {});
    if (!result.success && result.errors.every(({ kind, reason }) =>
      kind === "range" && reason.startsWith("Missing bound quantity"))) return undefined;
    return requireArchetypeFixture(result);
  };
  if (row.numbers) return row.numbers.some((own) => bound(own) === value);
  const first = bound(row.first ?? 0);
  const step = bound(row.step ?? 1);
  if (first === undefined || step === undefined || step <= 0) return false;
  const count = row.count === undefined && row.course.type === "places"
    ? row.course.places.length : bound(row.count);
  if (row.count !== undefined && count === undefined) return false;
  const index = (value - first) / step;
  return Number.isInteger(index) && index >= 0 && (count === undefined || index < count);
}
