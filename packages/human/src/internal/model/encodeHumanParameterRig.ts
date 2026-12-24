import { HUMAN_PARAMETER_RIG_VERSION } from "./HUMAN_PARAMETER_RIG_VERSION";
import type { IHumanParameterRig } from "./IHumanParameterRig";

/**
 * Encode a calibrated Human parameter rig and its provenance header into a
 * canonical little-endian binary envelope.
 *
 * Preserves `-0` and exact IEEE-754 binary64 bit patterns without `JSON.stringify`
 * so restored rigs match freshly built rigs under canonical compiler digests.
 */
export function encodeHumanParameterRig(
  rig: IHumanParameterRig,
  inputDigest: string,
  sdkIdentity: string,
): Uint8Array<ArrayBuffer> {
  let bytes: Uint8Array<ArrayBuffer> = new Uint8Array(4096);
  let view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;

  function reserve(count: number): number {
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      const next: Uint8Array<ArrayBuffer> = new Uint8Array(
        Math.max(offset, bytes.length * 2),
      );
      next.set(bytes);
      bytes = next;
      view = new DataView(bytes.buffer);
    }
    return start;
  }

  function writeU8(value: number): void {
    const at: number = reserve(1);
    bytes[at] = value;
  }

  function writeU32(value: number): void {
    const at: number = reserve(4);
    view.setUint32(at, value, true);
  }

  function writeString(text: string): void {
    writeU32(text.length);
    let at: number = reserve(text.length * 2);
    for (let i: number = 0; i < text.length; ++i, at += 2)
      view.setUint16(at, text.charCodeAt(i), true);
  }

  function writeValue(item: unknown): void {
    if (item === null) {
      writeU8(2);
      return;
    }
    switch (typeof item) {
      case "undefined":
        writeU8(1);
        return;
      case "boolean":
        writeU8(item ? 4 : 3);
        return;
      case "number": {
        writeU8(5);
        const at: number = reserve(8);
        view.setFloat64(at, item, true);
        return;
      }
      case "string":
        writeU8(6);
        writeString(item);
        return;
      case "object":
        break;
      case "bigint":
      case "function":
      case "symbol":
        throw new TypeError(
          "Parameter rig storage accepts only plain serializable values.",
        );
    }
    if (Array.isArray(item)) {
      writeU8(7);
      writeU32(item.length);
      for (let i: number = 0; i < item.length; ++i)
        if (Object.hasOwn(item, i)) writeValue(item[i]);
        else writeU8(0);
      return;
    }
    const keys: string[] = Object.keys(item).sort(
      (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0),
    );
    writeU8(10);
    writeU32(keys.length);
    const record: Record<string, unknown> = item as Record<string, unknown>;
    for (let i: number = 0; i < keys.length; ++i) {
      const key: string = keys[i]!;
      writeString(key);
      writeValue(record[key]);
    }
  }

  writeU8(MAGIC_0);
  writeU8(MAGIC_1);
  writeU8(MAGIC_2);
  writeU8(MAGIC_3);
  writeU32(HUMAN_PARAMETER_RIG_VERSION);
  writeString(sdkIdentity);
  writeString(inputDigest);
  writeValue(rig);

  const out: Uint8Array<ArrayBuffer> = new Uint8Array(offset);
  out.set(bytes.subarray(0, offset));
  return out;
}
const MAGIC_0: number = 0x41; // 'A'
const MAGIC_1: number = 0x4d; // 'M'
const MAGIC_2: number = 0x50; // 'P'

const MAGIC_3: number = 0x52; // 'R'
