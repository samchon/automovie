import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IModelValueHeld } from "./IModelValueHeld";
import { isModelRecord } from "./isModelRecord";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/**
 * Fold a declared value into an unsigned 32-bit FNV-1a hash of its structure,
 * which every value that {@link sameModelValue} finds equal shares.
 *
 * Numbers fold as their little-endian binary64 bytes, as `hashFnv1a32Float64`
 * does, so -0 and 0 differ. A record folds the keys that hold a value in sorted
 * order, and anything that is no plain record or list folds its kind alone,
 * because it is equal only to itself. Collisions are allowed: a table compares
 * the values of one hash whole, as Salsa `72657530fc` interns by
 * `hasher.hash_one(&key)` and then equality (`src/interned.rs`, `intern_id`).
 *
 * @param held Reads a record compared by what it holds, which folds that
 *   holding's label in place of its fields.
 */
export function hashModelValue(
  value: unknown,
  held?: IModelValueHeld.Reader,
): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  let hash: number = 0x811c9dc5;
  walk(value);
  return hash >>> 0;

  function fold(byte: number): void {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }

  function number(item: number): void {
    view.setFloat64(0, item, true);
    for (let byte: number = 0; byte < 8; ++byte) fold(view.getUint8(byte));
  }

  function text(item: string): void {
    number(item.length);
    for (let at: number = 0; at < item.length; ++at) {
      const unit: number = item.charCodeAt(at);
      fold(unit & 0xff);
      fold(unit >>> 8);
    }
  }

  function walk(item: unknown): void {
    if (typeof item === "number") {
      fold(NUMBER);
      number(item);
    } else if (typeof item === "string") {
      fold(TEXT);
      text(item);
    } else if (typeof item === "boolean") fold(item ? TRUE : FALSE);
    else if (item === null) fold(NULL);
    else if (item === undefined) fold(UNDEFINED);
    else if (Array.isArray(item)) {
      fold(LIST);
      number(item.length);
      for (const one of item) walk(one);
    } else if (typeof item !== "object" || !isModelRecord(item)) fold(OTHER);
    else {
      const holding: IModelValueHeld | undefined = held?.(item);
      if (holding !== undefined) {
        fold(HELD);
        text(holding.label);
        return;
      }
      const keys: string[] = Object.keys(item)
        .filter((key: string): boolean => item[key] !== undefined)
        .sort(compareCodeUnits);
      fold(RECORD);
      number(keys.length);
      for (const key of keys) {
        text(key);
        walk(item[key]);
      }
    }
  }
}

/** The bytes that tell the kinds of value apart. */
const NUMBER: number = 1;
const TEXT: number = 2;
const TRUE: number = 3;
const FALSE: number = 4;
const NULL: number = 5;
const UNDEFINED: number = 6;
const LIST: number = 7;
const RECORD: number = 8;
const OTHER: number = 9;
const HELD: number = 10;
