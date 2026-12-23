import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";

/**
 * Staging the striking cases share: a guard, a wound-up blow and a kick, each
 * authored as shares of the performer's stature so that one declaration stands
 * for every body of the survey.
 */
export namespace strikeStage {
  export type IGuard = Omit<Strike.IGuard, "hold">;

  /** What a blow leaves for its case to choose. */
  type Chosen = "target" | "outcome" | "lead";
  export type IHandBlow = Omit<Strike.IHandBlow, Chosen>;
  export type IBlow = Omit<Strike.IBlow, Chosen>;

  /** A place in the entered root's frame: left, up and ahead in shares of the stature. */
  export function mark(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "of",
      x: { shares: { stature: x } },
      y: { shares: { stature: y } },
      z: { shares: { stature: z } },
    };
  }

  /** A sole set down ahead of where it stands, or behind for a negative length. */
  export function ahead(
    side: AutoMovieHumanSide,
    length: IAutoMovieMotionFrameTargetProportional.ILength,
  ): IAutoMovieMotionFrameTarget {
    const from: IAutoMovieMotionFrameTarget = { type: "site", site: side === "left" ? "soleLeft" : "soleRight" };
    return {
      type: "proportional", of: { type: "root" }, axes: "of",
      x: { from }, y: { from }, z: { from, ...length },
    };
  }

  /** The other side of the body. */
  export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }

  /** +1 on the body's left, where the root's +X points, and -1 on its right. */
  function sign(side: AutoMovieHumanSide): 1 | -1 {
    return side === "left" ? 1 : -1;
  }

  /** The gloves before the chin, the rear one higher and closer to it. */
  export const GLOVES: Strike.IGuard["gloves"] = {
    left: { lead: { fist: mark(0.08, 0.81, 0.18) }, rear: { fist: mark(-0.08, 0.83, 0.125) } },
    right: { lead: { fist: mark(-0.08, 0.81, 0.18) }, rear: { fist: mark(0.08, 0.83, 0.125) } },
  };

  /** Feet a stride apart, the trunk turned a quarter away and the chin tucked. */
  export function guard(lead: AutoMovieHumanSide): IGuard {
    return {
      targets: {
        left: { lead: mark(0.08, 0, 0.125), rear: mark(-0.08, 0, -0.125), turn: -25 },
        right: { lead: mark(-0.08, 0, 0.125), rear: mark(0.08, 0, -0.125), turn: 25 },
      },
      gloves: GLOVES,
      depth: 0.04,
      tuck: 10,
      lift: 0.04,
      rearSeconds: 0.25,
      leadSeconds: 0.25,
      lead,
    };
  }

  /**
   * A straight thrown by one hand: a short step in, the hips and shoulders
   * turned behind the fist and the elbow kept under it.
   */
  export function straight(hand: AutoMovieHumanSide): IHandBlow {
    const s = sign(hand);
    return {
      gloves: GLOVES,
      bend: { type: "pole", target: mark(s * 0.137, 0.73, 0.1) },
      speed: 6,
      through: { x: 0, y: -1, z: 0 },
      brace: { flexion: 0, twist: -75 },
      windup: { target: mark(s * 0.09, 0.81, 0.215) },
      preparation: 0.15,
      delivery: 0.25,
      transfer: 0.025,
      followSeconds: 0.08,
      recovery: 0.25,
      follow: 0.04,
      body: AutoMovieMotionHumanBase.footwork({
        start: "start", end: "end", lift: 0.04,
        steps: [
          { side: "left", point: "sole", leave: "start", time: "chamber", target: ahead("left", { shares: { stature: 0.074 } }) },
          { side: "right", point: "sole", leave: "rearLift", time: "impact", forefoot: true,
            target: ahead("right", { shares: { stature: 0.074 } }) },
        ],
      }),
      layers: [{ type: "trunkTurn", props: {
        start: "start", end: "end", rise: { start: "start", end: "impact" }, fall: { start: "through", end: "end" },
        by: { type: "yaw", from: "hips", degrees: -35 * s }, righting: true,
      } }],
    };
  }

  /** One foot under the body from the launch to the return. */
  function standing(side: AutoMovieHumanSide): readonly IAutoMovieMotionHumanBase.ISupportContact<string>[] {
    return [{ effector: { type: "foot", side, point: "sole" }, start: "start", end: "end" }];
  }

  /**
   * A kick or a knee of one leg on the other: chambered with the knee raised to
   * the side of the target, then driven into its surface.
   */
  export function legBlow(leg: AutoMovieHumanSide, chamber: IAutoMovieMotionFrameTarget, speed: number): IBlow {
    return {
      speed,
      through: { x: 0, y: -1, z: 0 },
      windup: { target: chamber },
      preparation: 0.15,
      delivery: 0.28,
      followSeconds: 0.08,
      recovery: 0.25,
      follow: 0.04,
      body: AutoMovieMotionHumanBase.support({ contacts: standing(other(leg)), balance: "free", ends: "standing" }),
    };
  }

  /** A round kick's or a push kick's chamber beside the standing knee. */
  export function kick(leg: AutoMovieHumanSide): IBlow {
    return legBlow(leg, mark(sign(leg) * 0.1, 0.31, 0.1), 7);
  }

  /** A knee's chamber under its own hip. */
  export function knee(leg: AutoMovieHumanSide): IBlow {
    return legBlow(leg, mark(sign(leg) * 0.09, 0.3, 0.085), 5);
  }
}
