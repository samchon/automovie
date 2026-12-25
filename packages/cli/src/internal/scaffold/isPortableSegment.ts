/**
 * Whether every supported file system can hold a folder of this name.
 *
 * A workspace is shared between machines, so a name Windows refuses is refused
 * everywhere.
 *
 * @reference [Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file): reserved characters, device names, and refused trailing spaces or periods
 */
export function isPortableSegment(segment: string): boolean {
  return (
    segment !== "" &&
    !/[<>:"/\\|?*\u0000-\u001f]|[ .]$/u.test(segment) &&
    !/^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])(?:\.|$)/iu.test(segment)
  );
}
