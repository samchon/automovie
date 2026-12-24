import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/**
 * The person `a` takes one step with a throw or a blow: the act `goes`, whose moments are `still`,
 * `loads`, where the foot leaves, `passes`, `plants` and `over`, where the weight has come onto
 * that foot.
 */
export function strideWay({ side, to, still = 0.3, loads = 0.4, swings = 0.4, bears = 0.35, sinks = 0.06, share = 0.7 }: strideWay.IStride): IAutoMovieStagingGroup {
  const [other, out] = side === "left" ? (["right", -1] as const) : (["left", 1] as const);
  const { x = 0, z = 0 } = to;
  const hips = (part: number, y: number) => setCase.hipsAt({ x: 0.06 * out * (1 - 2 * part) + part * x, y, z: part * z });
  return AutoMovieMotionPassage.course({
    id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }],
    beats: [
      beat("still", still), beat("loads", loads, { root: hips(0, -0.02), sets: "still" }), beat("passes", swings / 2, { root: hips(0.2, -0.03), named: [footRaised(side, { x: -x / 2, y: 0.08, z: z / 2 })], sets: "loads" }),
      beat("plants", swings / 2, { root: hips(0.45, -sinks) }), beat("over", bears, { root: hips(share, -sinks) }),
    ],
    contacts: [
      ...["Heel", "ToePads"].map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "loads", sets: null })), stanceWay.placed(side, to, { from: "plants", to: null, sets: null }),
      // The heel behind comes up as the weight goes over the foot ahead.
      footing(`${other}Heel`, {}, { from: "begin", to: "plants", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: null, sets: null }),
    ],
  });
}
export namespace strideWay {
  /** One step. */
  export interface IStride {
    /** The foot that steps. */
    readonly side: AutoMovieHumanSide;

    /** Metres to the left and ahead by which it goes, and degrees by which its toes turn to the left. */
    readonly to: stanceWay.IFoot;

    /** Seconds of standing, until the foot leaves, in the air, and until the weight is over it. */
    readonly still?: number;
    readonly loads?: number;
    readonly swings?: number;
    readonly bears?: number;

    /** Metres by which the hips sink. */
    readonly sinks?: number;

    /** How far they have come from the one foothold to the other one at "over". 0.5, the weight is on both feet. 0.7 when absent. */
    readonly share?: number;
  }
}
