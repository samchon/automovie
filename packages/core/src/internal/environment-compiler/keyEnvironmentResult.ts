import type { EnvironmentResultKind } from "./EnvironmentResultKind";

/**
 * The name under which a step publishes a result and others read it.
 *
 * @param kind What the result is.
 * @param id The entry's id, or `<entry>/<name>` for one of its anchors or rooms.
 */
export function keyEnvironmentResult(
  kind: EnvironmentResultKind,
  id: string,
): string {
  return `${kind}:${id}`;
}
