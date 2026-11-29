import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Passes the head and trunk under an edge (a lintel, a car's roof rail, a
 * branch): the trunk flexes first, each bowing joint by one share of the
 * flexion its range leaves, the share the least that keeps the crown the
 * margin below the edge; where the full bow does not, the pelvis then drops by
 * the least that does (`AutoMovieMotionHumanTrunk.crouch`, the feet planted).
 */
export namespace AutoMovieMotionHumanDuck {
  /** The joints a duck bows, lumbar to the head. */
  export const BOW: readonly AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
  ];

  /**
   * A posture with the bowing joints flexed by a share of the flexion their
   * ranges leave.
   *
   * @param posture The posture.
   * @param share The share, 0 to 1.
   * @returns The bowed posture.
   */
  export function bowed(
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture {
    return pendingAuthoringMember("AutoMovieMotionHumanDuck.bowed", "L32", [posture, share]);
  }

  /**
   * The duck one posture needs under an edge: the bow's share, bisected, and
   * the pelvis drop, 0 while the bow alone passes.
   *
   * Refuses with `reach` (axis `edge`) where the full bow and the deepest
   * crouch the joints allow leave the crown above the edge, with `feasible`
   * the passable edge heights.
   *
   * @param body The body.
   * @param props The posture, the edge and the margin.
   * @returns The duck.
   */
  export function depth(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanDuck.IDepth,
  ): IAutoMovieMotionHumanDuck.IDuck {
    return pendingAuthoringMember("AutoMovieMotionHumanDuck.depth", "L32", [body, props]);
  }

  /**
   * Passes under an edge over a window: the duck solved where the root
   * travels under the edge, grown and faded over `lead` seconds around each
   * solved instant so the head goes down before it reaches the edge, the edge
   * read live.
   *
   * Refuses as `depth` does.
   *
   * @param context The occurrence's context.
   * @param props The phases, the edge, the window, the margin and the lead.
   * @returns The part.
   */
  export function under<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanDuck.under", "L32", [context, props]);
  }
}
