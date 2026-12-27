import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { IArrayReference } from "./IArrayReference";
import type { IOpenArchive } from "./IOpenArchive";
import type { IReadArrayArchiveProps } from "./IReadArrayArchiveProps";
import type { IStoredArray } from "./IStoredArray";
import { digestArchive } from "./digestArchive";
import { pointerTo } from "./pointerTo";

/**
 * Open a file of `writeArrayArchive` and give the document with what `take` makes of
 * each array.
 *
 * The digest and the metadata are compared before any array is taken, and every
 * array has to follow the one before without a gap or an overlap.
 *
 * @throws {Error} For a damaged file, or other metadata than expected.
 */
export function openArrayArchive(
  {
    bytes,
    metadata = {},
    digest = digestArchive,
  }: Pick<IReadArrayArchiveProps, "bytes" | "metadata" | "digest">,
  take: (array: IStoredArray) => unknown,
): IOpenArchive {
  const end: number = bytes.length - 32;
  if (end < 8) throw new Error("The archive is damaged: it is too short.");
  const sum: Uint8Array = digest(bytes.subarray(0, end));
  if (sum.length !== 32)
    throw new Error(`The digest of an archive has ${sum.length} bytes in place of 32.`);
  if (sum.some((byte, i) => byte !== bytes[end + i]))
    throw new Error("The archive is damaged: its digest is another one.");
  const start: number =
    8 +
      Number(new DataView(bytes.buffer, bytes.byteOffset).getBigUint64(0, true));
  if (start > end || start % 8 !== 0)
    throw new Error("The archive is damaged: its header does not end inside it.");
  const { __metadata__: written, ...places } = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(8, start)),
  ) as Record<string, unknown> & { __metadata__?: Record<string, string> };
  if (typeof written?.document !== "string")
    throw new Error("The archive is damaged: it has no document.");
  const { document, ...stated } = written;
  for (const [name, value] of Object.entries(metadata))
    if (stated[name] !== value)
      throw new Error(
        `The archive states "${stated[name]}" as ${name} in place of "${value}".`,
      );

  const unread: Set<string> = new Set(Object.keys(places));
  let used: number = 0;

  const restore = (value: unknown, pointer: string): unknown => {
    if (value === null || typeof value !== "object") return value;
    if (Array.isArray(value))
      return value.map((element, i) => restore(element, pointerTo(pointer, i)));
    if (Object.hasOwn(value, "$number"))
      return Number((value as { $number: string }).$number);
    if (Object.hasOwn(value, "$array"))
      return take(locate(value as IArrayReference, pointer));
    const members: object = Object.hasOwn(value, "$object")
      ? (value as { $object: object }).$object
      : value;
    return Object.fromEntries(
      Object.entries(members).map(([key, member]) => [
        key,
        restore(member, pointerTo(pointer, key)),
      ]),
    );
  };

  const locate = (
    reference: IArrayReference,
    pointer: string,
  ): IStoredArray => {
    const damaged = (reason: string): Error =>
      new Error(`The archive is damaged: the array at "${pointer}" ${reason}.`);
    const { $array: type, count, stride = 1, steps, directions } = reference;
    const kind = ARCHIVE_ARRAYS.get(type);
    if (kind === undefined) throw damaged(`has the unknown type ${type}`);
    if (!unread.delete(pointer)) throw damaged("has no place");
    const place = places[pointer] as {
      dtype?: unknown;
      shape?: readonly unknown[];
      data_offsets?: readonly unknown[];
    } | null;
    const stored: unknown = place?.shape?.[0];
    const packed: boolean = count !== undefined;
    const begin: number = 8 * Math.ceil(used / 8);
    const next: number = begin + Number(stored) * (packed ? 1 : kind.size);
    if (
      !isCount(stored) ||
      place?.shape?.length !== 1 ||
      place.dtype !== (packed ? "U8" : kind.dtype) ||
      place.data_offsets?.length !== 2 ||
      place.data_offsets[0] !== begin ||
      place.data_offsets[1] !== next ||
      next > end - start
    )
      throw damaged("has a place that does not fit it");
    used = next;
    const length: number = count ?? stored;
    const formed: boolean = directions === true || steps !== undefined;
    if (
      !isCount(length) ||
      !isCount(stride) ||
      stride === 0 ||
      (directions === true && length % 3 !== 0) ||
      (steps !== undefined && (steps <= 0 || steps === Infinity)) ||
      (formed && type !== "Float32Array" && type !== "Float64Array")
    )
      throw damaged("is described wrongly");
    return {
      pointer,
      reference,
      length,
      bytes: bytes.subarray(start + begin, start + next),
    };
  };

  const restored: unknown = restore(JSON.parse(document), "");
  if (used !== end - start || unread.size !== 0)
    throw new Error("The archive is damaged: it holds more than its document names.");
  return { document: restored, metadata: stated };
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
