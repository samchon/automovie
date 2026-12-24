/**
 * Whether every supported file system can hold a folder of this name.
 *
 * A workspace is shared between machines, so a name Windows refuses is refused
 * everywhere.
 *
 * @reference Microsoft Learn, "Naming Files, Paths, and Namespaces", section
 *   "Naming Conventions"
 *   (https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file, read
 *   2026-12-23): the reserved characters, the reserved device names, also with
 *   an extension and with the superscript digits, and the refused final space
 *   or period.
 */
export function isPortableSegment(segment: string): boolean {
  return (
    segment !== "" &&
    !/[<>:"/\\|?*\u0000-\u001f]|[ .]$/u.test(segment) &&
    !/^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])(?:\.|$)/iu.test(segment)
  );
}
