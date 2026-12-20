/**
 * The plain name a capture can own below its output directory.
 */
export const CAPTURE_FILE_NAME: RegExp = /^(?!\.{1,2}$)[^/\\:\0]+$/u;
