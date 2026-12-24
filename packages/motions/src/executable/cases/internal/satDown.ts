import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieBodyMeasure, IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanSeatedTransitions as Seated } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { socialActCase } from "./socialActCase";

const { at, fixture } = socialActCase;

/**
 * Somebody sits down on a chair as high as their knee pit, its front edge over their heels.
 *
 * @param body The sitter's lengths.
 * @param kind A dining chair, or an armchair for hands that need its arms.
 * @returns The track up to the seat, and the chair as the prop `chair`.
 */
export function satDown(
  body: IAutoMovieBodyMeasure,
  kind: "dining" | "armchair" = "dining",
): { chain: AutoMovieMotionHumanChainCore; props: IAutoMovieMotionPerformance.IProp[] } {
  const depth: number = 0.9 * body.thigh;
  return {
    props: [fixture("chair", AutoMovieArchetypeSeat.create({
      location: here(), kind, mass: kind === "dining" ? 5 : 15, seatHeight: satDown.kneePit(body), seatDepth: depth,
    }, 1), at(0, 0, -body.heel - depth / 2))],
    chain: AutoMovieMotionHumanChain.subject("a", here()).play({
      id: "sit", ...Seated.sit({ ...satDown.SITTING, seat: satDown.SEAT }),
    }),
  };
}

export namespace satDown {
  /**
   * The seat of the prop `chair`, named by its carrier: the hips come to rest behind the
   * front edge. The bare site would be that edge itself.
   */
  export const SEAT = { carrier: "chair", point: "seat" } as const;

  /** Seconds to go down, to lean forward over the feet, to settle and to stay. */
  export const SITTING = { descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 } as const;

  /** The height of the under side of a bent knee over the floor, where a seat lets both feet stand. */
  export function kneePit(body: IAutoMovieBodyMeasure): number {
    return body.ankleHeight + body.shank - body.thighRadius;
  }
}
