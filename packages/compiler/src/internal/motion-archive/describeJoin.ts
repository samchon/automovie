import { digest } from "../content";
import type { ICompilationInput } from "./ICompilationInput";

/**
 * Say in one text from what a staging goes on. Null when nothing went before.
 *
 * @todo It names the whole earlier motion. It has to be the digest of the state just
 *   before the join, so that a change behind the join leaves a stored motion good. The
 *   engine has no function yet that reads this state.
 */
export function describeJoin(continues: ICompilationInput["continues"]): string | null {
  return continues && digest([continues.motion.digest, continues.second]);
}
