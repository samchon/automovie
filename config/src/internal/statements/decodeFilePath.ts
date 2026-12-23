/** Forward slashes and decoded escapes, as the checker spells file URLs. */
export function decodeFilePath(file: string): string {
  return decodeURIComponent(file.replace(/^file:\/\/\/?/, "")).replaceAll("\\", "/");
}
