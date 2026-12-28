/**
 * Serialize a value to the compact text of `JSON.stringify`, a piece at a time,
 * so that no string holds the whole of it.
 *
 * It follows ECMA-262, "SerializeJSONProperty", without `JSON.rawJSON`, and
 * walks on its own stack, so depth costs no call and a caller waits once for
 * each piece instead of once for each value.
 *
 * @param size The characters after which a piece ends. Text that belongs
 *   together, such as one string, may take it beyond.
 * @returns Asked again and again, the next piece, and null after the last.
 * @throws {TypeError} When the value contains itself, or a `bigint`.
 */
export function createJsonPieces(
  value: unknown,
  size: number,
): () => string | null {
  const stack: IOpen[] = [];
  const open: Set<object> = new Set();
  let text: string = "";
  begin(resolve(value, ""));
  return (): string | null => {
    while (text.length < size && stack.length > 0) step(stack.at(-1)!);
    const piece: string = text;
    text = "";
    return piece === "" ? null : piece;
  };

  /** Write the next member of what is open, or its end. */
  function step(top: IOpen): void {
    if (top.next === top.length) {
      text += top.keys === null ? "]" : "}";
      open.delete(top.of);
      stack.pop();
      return;
    }
    const index: number = top.next++;
    if (top.keys === null) {
      if (index > 0) text += ",";
      const list: readonly unknown[] = top.of as readonly unknown[];
      const end: number = endNumbers(list, index);
      if (end > index) {
        text += JSON.stringify(list.slice(index, end)).slice(1, -1);
        top.next = end;
      } else begin(resolve(list[index], String(index)));
      return;
    }
    const key: string = top.keys[index]!;
    const member: unknown = resolve(
      (top.of as Readonly<Record<string, unknown>>)[key],
      key,
    );
    if (isLeftOut(member)) return;
    text += `${top.empty ? "" : ","}${JSON.stringify(key)}:`;
    top.empty = false;
    begin(member);
  }

  /** Write a value, or open it when it has members. */
  function begin(one: unknown): void {
    if (typeof one !== "object" || one === null) {
      text += isLeftOut(one) ? "null" : JSON.stringify(one);
      return;
    }
    if (open.has(one))
      throw new TypeError("Converting circular structure to JSON");
    open.add(one);
    const keys: string[] | null = Array.isArray(one) ? null : Object.keys(one);
    stack.push({
      of: one,
      keys,
      length: keys === null ? (one as readonly unknown[]).length : keys.length,
      next: 0,
      empty: true,
    });
    text += keys === null ? "[" : "{";
  }
}

/** A list or an object whose members are being written. */
interface IOpen {
  readonly of: object;

  /** The names of an object's members, or null for a list. */
  readonly keys: readonly string[] | null;
  readonly length: number;
  next: number;

  /** Whether an object has written no member yet. */
  empty: boolean;
}

/** Numbers that one call of `JSON.stringify` writes at once. */
const RUN: number = 4_096;

/** Where the run of numbers ends that begins at an index of a list. */
function endNumbers(list: readonly unknown[], from: number): number {
  const last: number = Math.min(list.length, from + RUN);
  let end: number = from;
  while (end < last && typeof list[end] === "number") ++end;
  return end;
}

/** What JSON has no text for: an object leaves it out, and a list writes null. */
function isLeftOut(value: unknown): boolean {
  return (
    value === undefined ||
    typeof value === "function" ||
    typeof value === "symbol"
  );
}

/** What a value gives to be written: its own `toJSON`, and a boxed value's primitive. */
function resolve(value: unknown, key: string): unknown {
  const given: unknown =
    value !== null &&
    (typeof value === "object" ||
      typeof value === "function" ||
      typeof value === "bigint") &&
    typeof (value as IGiving).toJSON === "function"
      ? (value as IGiving).toJSON!(key)
      : value;
  return given instanceof Number ||
    given instanceof String ||
    given instanceof Boolean
    ? given.valueOf()
    : given;
}

interface IGiving {
  toJSON?(key: string): unknown;
}
