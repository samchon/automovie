import { digest } from "../content";
import type { ICompilationInput } from "./ICompilationInput";

/**
 * Say in one text from what a staging goes on. Null when nothing went before.
 *
 * It is the digest of the state just before the join, so a change behind the join leaves
 * a stored motion good. A rig stands in it by its own digest, which holds no place in the
 * source.
 */
export function describeJoin(
  continues: ICompilationInput["continues"],
): string | null {
  return continues && digest({
    ...continues, bodies: continues.bodies.map(({ rig, ...body }) => ({ ...body, rig: rig.digest })),
  });
}
