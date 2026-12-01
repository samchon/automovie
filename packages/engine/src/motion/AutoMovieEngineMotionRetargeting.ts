import type {
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieMotion,
  IAutoMoviePreserveRetargetContacts,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetHandContact,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionRetargetChains } from "./IAutoMovieEngineMotionRetargetChains";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { preserveRetargetContacts as preserveRetargetContactsImplementation } from "./internal/preserveRetargetContacts";
import { retargetHumanoidMotion as retargetHumanoidMotionImplementation } from "./internal/retargetHumanoidMotion";

/** Public operations for Auto Movie Engine Motion Retargeting. */
export namespace AutoMovieEngineMotionRetargeting {
  /**
   * Correct a root-scaled retarget clip at its existing authored key times
   * using each source frame's foot/declared hand contact mapped by rootScale.
   * Source slides persist; ROM-limited residuals above tolerance*rootScale are
   * collector warnings, while ground callback exceptions propagate. Inputs have
   * passed retarget admission and parallel source/target key times agree.
   */
  export function preserveRetargetContacts(
    props: IAutoMoviePreserveRetargetContacts.IProps,
  ): IAutoMovieMotion {
    return preserveRetargetContactsImplementation(props);
  }

  /**
   * Retarget an admitted clinical clip from one normalized rig to another,
   * scaling root translation by positive explicit scale or target/source rest
   * height and preserving root rotation. Source, rig/mapping and enabled
   * static-contact failures return null motion/characterization with located
   * validation; target-ROM failure also returns null. Dynamic ground callback
   * failures propagate, and contact residual warnings may accompany a
   * successful motion.
   */
  export function retargetHumanoidMotion(
    props: IAutoMovieHumanoidRetargetProps,
  ): IAutoMovieHumanoidRetargetResult {
    return retargetHumanoidMotionImplementation(props);
  }

  /**
   * Append field-located errors for an enabled retarget contact policy before
   * source FK or IK. Disabled contact preservation ignores its unused numeric
   * policy; ground callback results are validated only when sampled.
   */
  export function validateRetargetContacts(
    contacts: IAutoMovieRetargetContactProps | undefined,
    duration: number,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (contacts === undefined || contacts.enabled === false) return;
    if (contacts.tolerance !== undefined)
      collector.range(
        "$input.contacts.tolerance",
        contacts.tolerance,
        0,
        Infinity,
        "contact tolerance",
      );
    (contacts.hands ?? []).forEach(
      (hand: IAutoMovieRetargetHandContact, index: number): void => {
        const base: string = `$input.contacts.hands[${index}]`;
        collector.range(
          `${base}.start`,
          hand.start,
          0,
          duration,
          "hand contact start",
        );
        collector.range(`${base}.end`, hand.end, 0, duration, "hand contact end");
        if (hand.end < hand.start)
          collector.push(
            "temporal",
            `${base}.end`,
            "hand contact end must be at or after start",
            hand.end,
          );
      },
    );
  }

  /**
   * Carries a motion between any two skeletons by naming the chains they share.
   *
   * Use it for an animal, a monster or a machine. For two humanoids use
   * `retargetHumanoidMotion`. Split the root's travel first with
   * `AutoMovieEngineMotionClip.extractRoot` where it is wanted apart.
   *
   * Skill and seed change nothing here.
   *
   * Follows the operation stack of Unreal's IK Retargeter, from its
   * documentation, and ozz-animation 744eb9d, MIT, for the limbs. No open
   * source retargets by chains.
   *
   * @param props The skeletons, chains, operations and source motion.
   * @returns The target's motion, or a refusal: `bones` (axis `source[i]` or
   *   `target[i]`) unknown or before its parent: fix the order; `chains` (axis
   *   `chains[i]`) with an unknown bone: fix it; `operations` (axis
   *   `operations`) for none: give one; `reach` (axis `chains[i]`) of no
   *   length: choose other bones.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function retargetChains(
    props: IAutoMovieEngineMotionRetargetChains.IProps,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionRetargetChains.IPrepared>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionRetargetChains.RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRetargeting.retargetChains", [
      props,
    ]);
  }
}
