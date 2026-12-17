import { motionFoundationOwners } from "./motionFoundationOwners";

/** Select the first stage once. No action context is touched before activation. */
export function compileMotionFoundation<Kind extends keyof typeof motionFoundationOwners>(
  kind: Kind,
): (typeof motionFoundationOwners)[Kind] {
  return motionFoundationOwners[kind];
}
