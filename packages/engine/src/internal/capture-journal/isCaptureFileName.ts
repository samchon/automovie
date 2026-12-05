/** Check an in-folder filename without path steps or device prefixes. */
export function isCaptureFileName(value: unknown): value is string {
  return typeof value === "string" && CAPTURE_FILE_NAME.test(value);
}

/**
 * The plain name a capture can own below its output directory.
 */
const CAPTURE_FILE_NAME: RegExp = /^(?!\.{1,2}$)[^/\\:\0]+$/u;
