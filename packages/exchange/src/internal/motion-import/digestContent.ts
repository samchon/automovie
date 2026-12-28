import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
} from "@automovie/geometry";

/**
 * Digest a value by what it holds. Every list of numbers enters as the digest of
 * its float64 bytes, low byte first, so a long clip makes no long text. Negative
 * zero counts as zero. A list that several members share is digested once.
 *
 * @param digest Digest of the given bytes.
 */
export function digestContent(
  value: unknown,
  digest: (bytes: Uint8Array) => string = AutoMovieGeometryPicture.digestAutoMovieBytes,
): string {
  const lists: Map<object, IDigestedList> = new Map();
  return digest(
    new Uint8Array(
      AutoMovieGeometryPicture.utf8Bytes(
        AutoMovieGeometryCanonicalJson.canonicalize(condense(value)),
      ),
    ),
  );

  /** Replace the lists of numbers inside a value by their digests. */
  function condense(value: unknown): unknown {
    if (Object.is(value, -0)) return 0;
    if (typeof value !== "object" || value === null) return value;
    const known: IDigestedList | undefined = lists.get(value);
    if (known !== undefined) return known;
    const list: readonly unknown[] | null = Array.isArray(value)
      ? value
      : ArrayBuffer.isView(value) && !(value instanceof DataView)
        ? Array.from(value as unknown as ArrayLike<number>)
        : null;
    if (list === null)
      return Object.fromEntries(
        Object.entries(value).map((
          [key, item]: [string, unknown],
        ): [string, unknown] => [
          key,
          condense(item),
        ]),
      );
    const numeric: boolean =
      list.length !== 0 &&
      list.every((item: unknown): boolean => typeof item === "number");
    if (!numeric) return list.map(condense);
    const bytes: Uint8Array = new Uint8Array(list.length * 8);
    const view: DataView = new DataView(bytes.buffer);
    list.forEach((item: unknown, index: number): void =>
      view.setFloat64(index * 8, (item as number) + 0, true),
    );
    const digested: IDigestedList = { float64: digest(bytes) };
    lists.set(value, digested);
    return digested;
  }
}

/** What stands for a list of numbers. */
interface IDigestedList {
  readonly float64: string;
}
