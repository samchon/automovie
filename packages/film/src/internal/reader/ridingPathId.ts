/** Use the same escaped occurrence address as the environment placement. */
export function ridingPathId(path: readonly string[]): string {
  return path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
}
