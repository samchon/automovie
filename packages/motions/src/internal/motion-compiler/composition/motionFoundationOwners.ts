import { baseLie } from "../../base/baseLie";
import { bindHeldFoundation } from "./bindHeldFoundation";
import { compileMotionEntry } from "./compileMotionEntry";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";

/** Bind each entry operation once for use in complete and staged compositions. */
export const motionFoundationOwners: {
  readonly entered: ReturnType<typeof compileMotionEntry>;
  readonly enteredStanding: ReturnType<typeof bindHeldFoundation>;
  readonly lie: ReturnType<typeof bindHeldFoundation>;
} = {
  entered: compileMotionEntry({}),
  enteredStanding: bindHeldFoundation(prepareEnteredStandingBase),
  lie: bindHeldFoundation(baseLie),
};
