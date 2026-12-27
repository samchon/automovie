import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Whether a compiled part is the named part of a declaration, or a copy of it where a repeat stands it up. */
export function showsPart<Id extends string, D extends string>(
  { repeats, mirrors }: Pick<IAutoMovieModelDeclaration<Id, D>, "repeats" | "mirrors">,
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
  const bound = (item: unknown): number | undefined => {
    if (typeof item === "number") return item;
    if (!item || typeof item !== "object") return undefined;
    if ("dimension" in item && typeof item.dimension === "string" && !("model" in item))
      return dimensions[item.dimension];
    if ("operator" in item && item.operator === "-" && "left" in item && "right" in item) {
      const left = bound(item.left);
      const right = bound(item.right);
      if (left !== undefined && right !== undefined) return left - right;
    }
    return undefined;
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
