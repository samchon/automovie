import { LOCAL_EDITION } from "./LOCAL_EDITION";

/**
 * Mark an opaque lookup whose caller already read the versioned source.
 * The first slot distinguishes instances within the session. Only the second
 * slot names additional content beyond that tracked source across sessions.
 */
export function withLocalEdition<Input>(
  key: (input: Input) => readonly [number, unknown],
) {
  return Object.assign(key, { [LOCAL_EDITION]: true });
}
