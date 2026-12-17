/** Check one portable directory or file component before path normalization. */
export function validateExportName(name: string): void {
  if (!name || name.trim() !== name || name.endsWith(".")
    || /[<>:"/\\|?*%#]/u.test(name) || /\p{Cc}/u.test(name)
    || /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/iu.test(name)
    || Buffer.byteLength(name) > 255 || Buffer.from(name).toString() !== name)
    throw new Error("Choose a portable, nonreserved export name without traversal or URI escapes.");
}
