import { assertUniqueJsonObjectMembers } from "./assertUniqueJsonObjectMembers";

/**
 * Decode strict UTF-8 JSON and refuse duplicate decoded member names.
 */
export function decodeJson(bytes: Uint8Array): unknown {
  try {
    const text: string = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes,
    );
    const value: unknown = JSON.parse(text);
    assertUniqueJsonObjectMembers(text);
    return value;
  } catch (error) {
    throw new Error(
      `External model JSON is invalid: ${(error as Error).message}.`,
    );
  }
}
