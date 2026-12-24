import { HUMAN_PARAMETER_RIG_VERSION } from "./HUMAN_PARAMETER_RIG_VERSION";
import type { IHumanParameterRig } from "./IHumanParameterRig";

/**
 * Decode and verify a durable parameter-rig archive purely by provenance and
 * structural integrity without re-running `humanParameterRig`.
 *
 * Returns `null` when the envelope magic, format version, compiler SDK
 * identity, input digest or decoded shape fails validation so callers rebuild
 * cleanly.
 */
export function decodeHumanParameterRig(
  bytes: Uint8Array,
  expectedInputDigest: string,
  expectedSdkIdentity: string,
): IHumanParameterRig | null {
  if (bytes.byteLength < 16) return null;
  if (
    bytes[0] !== MAGIC_0 ||
    bytes[1] !== MAGIC_1 ||
    bytes[2] !== MAGIC_2 ||
    bytes[3] !== MAGIC_3
  )
    return null;

  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let offset: number = 4;

  function take(size: number): number {
    if (size < 0 || size > bytes.byteLength - offset)
      throw new RangeError("Truncated parameter rig archive.");
    const start: number = offset;
    offset += size;
    return start;
  }

  function readU32(): number {
    return view.getUint32(take(4), true);
  }

  function readString(): string {
    const length: number = readU32();
    const byteLength: number = length * 2;
    if (byteLength > bytes.byteLength - offset)
      throw new RangeError("Truncated parameter rig string.");
    const start: number = take(byteLength);
    let text: string = "";
    for (let i: number = 0; i < length; ++i)
      text += String.fromCharCode(view.getUint16(start + i * 2, true));
    return text;
  }

  function readValue(): unknown {
    const kind: number = bytes[take(1)]!;
    switch (kind) {
      case 1:
        return undefined;
      case 2:
        return null;
      case 3:
        return false;
      case 4:
        return true;
      case 5:
        return view.getFloat64(take(8), true);
      case 6:
        return readString();
      case 7: {
        const length: number = readU32();
        if (length > bytes.byteLength - offset)
          throw new RangeError("Invalid parameter rig array length.");
        const values: unknown[] = new Array<unknown>(length);
        for (let i: number = 0; i < length; ++i) {
          if (offset < bytes.byteLength && bytes[offset] === 0) ++offset;
          else values[i] = readValue();
        }
        return values;
      }
      case 10: {
        const length: number = readU32();
        const record: Record<string, unknown> = {};
        for (let i: number = 0; i < length; ++i) {
          const key: string = readString();
          Object.defineProperty(record, key, {
            value: readValue(),
            writable: true,
            enumerable: true,
            configurable: true,
          });
        }
        return record;
      }
      default:
        throw new RangeError("Unknown parameter rig value tag.");
    }
  }

  try {
    const version: number = readU32();
    if (version !== HUMAN_PARAMETER_RIG_VERSION) return null;
    const sdkIdentity: string = readString();
    if (sdkIdentity !== expectedSdkIdentity) return null;
    const inputDigest: string = readString();
    if (inputDigest !== expectedInputDigest) return null;
    const payload: unknown = readValue();
    if (offset !== bytes.byteLength) return null;
    return isValidParameterRig(payload) ? payload : null;
  } catch {
    return null;
  }
}
const MAGIC_0: number = 0x41; // 'A'
const MAGIC_1: number = 0x4d; // 'M'
const MAGIC_2: number = 0x50; // 'P'

const MAGIC_3: number = 0x52; // 'R'

function isValidParameterRig(value: unknown): value is IHumanParameterRig {
  if (value === null || typeof value !== "object") return false;
  const rig: Record<string, unknown> = value as Record<string, unknown>;
  const skeleton: unknown = rig.skeleton;
  if (skeleton === null || typeof skeleton !== "object") return false;
  const skel: Record<string, unknown> = skeleton as Record<string, unknown>;
  if (
    !Array.isArray(skel.bones) ||
    skel.bones.length === 0 ||
    !Array.isArray(skel.centerlines) ||
    !Array.isArray(skel.helpers)
  )
    return false;
  if (!Array.isArray(rig.bind) || !Array.isArray(rig.observations))
    return false;
  const measures: unknown = rig.measures;
  if (measures === null || typeof measures !== "object") return false;
  const m: Record<string, unknown> = measures as Record<string, unknown>;
  return (
    (m.sex === "female" || m.sex === "male") &&
    typeof m.stature === "number" &&
    m.stature > 0
  );
}
