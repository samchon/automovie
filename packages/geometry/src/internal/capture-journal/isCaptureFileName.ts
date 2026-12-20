import { CAPTURE_FILE_NAME } from "./CAPTURE_FILE_NAME";

/** Check an in-folder filename without path steps or device prefixes. */
export function isCaptureFileName(value: unknown): value is string {
  return typeof value === "string" && CAPTURE_FILE_NAME.test(value);
}
