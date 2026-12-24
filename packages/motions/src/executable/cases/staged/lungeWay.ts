import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/**
 * One foot of the person `a` goes ahead and lands as a thrust arrives. Then it comes back, or the
 * other foot comes after it: the act `goes` with the moments `still`, `loads`, `passes`, `plants`,
 * `stays`, `follows`, `lands` and `stands`.
 */
export function lungeWay({ side, metres, returns, sinks }: lungeWay.ILunge): IAutoMovieStagingGroup {
  const [other, out] = side === "left" ? (["right", 1] as const) : (["left", -1] as const);
  const [moving, bearing] = returns ? ([side, other] as const) : ([other, side] as const);
  const ends: number = returns ? 0 : metres;
  return AutoMovieMotionPassage.course({
    id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "stands", to: null }],
    beats: [
      beat("still", 0.3), beat("loads", 0.4, { root: setCase.hipsAt(limbs.metres({ x: -0.06 * out, y: -0.03 })), sets: "still" }), beat("passes", 0.16, { root: setCase.hipsAt(limbs.metres({ y: -sinks / 2, z: 0.2 * metres })), named: [footRaised(side, limbs.metres({ y: 0.05, z: metres / 2 }))] }),
      beat("plants", 0.16, { root: setCase.hipsAt(limbs.metres({ y: -sinks, z: 0.58 * metres })) }), beat("stays", 0.25, { root: setCase.hipsAt(limbs.metres({ y: -sinks, z: 0.6 * metres })) }),
      beat("follows", 0.3, { root: setCase.hipsAt(limbs.metres({ y: -0.04, z: returns ? 0.1 * metres : 0.9 * metres })) }), beat("closes", 0.16, { named: [footRaised(moving, limbs.metres({ y: 0.05, z: metres / 2 }))] }), beat("lands", 0.16, { root: setCase.hipsAt(limbs.metres({ y: -0.02, z: ends })) }),
      beat("stands", 0.4, { root: setCase.hipsAt(limbs.metres({ z: ends })) }),
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "loads", sets: null })), stanceWay.placed(side, { z: limbs.inLegs(metres) }, { from: "plants", to: returns ? "follows" : null, sets: null }, limbs.legOf("a")),
      // The heel behind comes up in a long lunge, and the toes stay.
      footing(`${other}Heel`, {}, { from: "begin", to: "passes", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: returns ? null : "follows", sets: null }),
      stanceWay.placed(moving, { z: limbs.inLegs(ends) }, { from: "lands", to: null, sets: null }, limbs.legOf("a")), ...(returns ? [footing(`${bearing}Heel`, {}, { from: "lands", to: null, sets: "follows" })] : []),
    ],
  });
}
export namespace lungeWay {
  /** One step or lunge. */
  export interface ILunge {
    /** The foot that goes. */
    readonly side: AutoMovieHumanSide;

    /** How far it goes, in metres as `limbs.metres` counts them. */
    readonly metres: number;

    /** Whether it comes back. Else the other foot comes after it. */
    readonly returns: boolean;

    /** By how much the hips sink, counted in the same way. */
    readonly sinks: number;
  }
}
