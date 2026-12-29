/** Preserve literal segment boundaries in station, link and furniture keys. */
export function stationPathKey(path: readonly string[]): string {
  return path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
}
