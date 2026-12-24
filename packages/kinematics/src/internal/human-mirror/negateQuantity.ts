import { isRecord } from "./isRecord";

/**
 * Change the sign of a declared scalar, a range or a drawn quantity.
 *
 * A drawn quantity keeps its key and its draw, so the image takes exactly the
 * opposite value. A range of `from` and `to`, or of `min` and `max`, also
 * exchanges its ends. A value without a sign stays.
 */
export function negateQuantity(value: unknown): unknown {
  if (typeof value === "number") return 0 - value;
  if (!isRecord(value)) return value;
  const next: Record<string, unknown> = { ...value };
  if ("novice" in value) {
    next.novice = negateQuantity(value.novice);
    next.elite = negateQuantity(value.elite);
    return next;
  }
  for (
    const [low, high] of
    [["min", "max"], ["from", "to"], ["minimum", "maximum"]] as const
  )
    if (typeof value[low] === "number" && typeof value[high] === "number") {
      // `between` is drawn from its first end, so its ends keep their order.
      const drawn: boolean = value.type === "between";
      next[low] = negateQuantity(value[drawn ? low : high]);
      next[high] = negateQuantity(value[drawn ? high : low]);
      return next;
    }
  switch (value.type) {
    case "range":
      next.range = negateQuantity(value.range);
      return next;
    case "scattered":
      next.value = negateQuantity(value.value);
      return next;
    case "choice":
      next.options = (value.options as readonly Readonly<Record<string, unknown>>[])
        .map((option) => ({ ...option, value: negateQuantity(option.value) }));
      return next;
    case "default":
      next.share = 0 - ((value.share as number | undefined) ?? 1);
      return next;
    case "jointRange":
    case "jointTwist":
      next.share = negateQuantity(value.share);
      return next;
  }
  if ("metres" in value) next.metres = negateQuantity(value.metres);
  for (const key of ["shares", "radii"]) {
    const record: unknown = value[key];
    if (isRecord(record))
      next[key] =
        Object.fromEntries(Object.entries(record).map((
        [name, share],
      ) => [name, negateQuantity(share)]));
  }
  return next;
}
