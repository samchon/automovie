/** Spell a path as the environment does, with separators only between names. */
export function placePath(path: readonly string[]): string {
  return path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
}
