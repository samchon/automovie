/**
 * Whether a text names a producer of archives: at most 64 characters of
 * lower-case words and digits joined by hyphens.
 *
 * Any such name is a producer. Its entries export `prepareArchive` and its
 * archives name it in their metadata, so a new kind of archive needs no change
 * of the host.
 */
export function isPageArchiveProducer(name: string): boolean {
  return name.length <= 64 &&
    /^[a-z][a-z\d-]*$/u.test(name) &&
    !name.endsWith("-") &&
    !name.includes("--");
}
