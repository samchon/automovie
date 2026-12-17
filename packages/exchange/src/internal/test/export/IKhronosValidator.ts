import type { IKhronosOptions } from "./IKhronosOptions";
import type { IKhronosReport } from "./IKhronosReport";

/** The glTF Validator Node API exposes no TypeScript declarations. */
export interface IKhronosValidator {
  /** Validate the main asset and every referenced in-memory resource. */
  validateBytes(data: Uint8Array, options: IKhronosOptions): Promise<IKhronosReport>;
}
