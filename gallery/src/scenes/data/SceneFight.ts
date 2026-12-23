import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanDefend,
} from "@automovie/interface";
import type { AutoMovieMotionHumanGuard, AutoMovieMotionHumanStrike } from "@automovie/motions";

import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";

/**
 * What a fight scene states: who stands how, who is hit where and how it ends.
 *
 * The motion package brings the guard, the steps, the blows and the defences
 * with their names, so none of their form stands here.
 */
export namespace SceneFight {
  /** Every fighter of these scenes leads with the left, also where a step has left the feet level. */
  export const ORTHODOX = { lead: "left" } as const satisfies { lead: AutoMovieHumanSide };

  /** A region of another performer, followed as they move. */
  export function site(entity: string, region: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site: region };
  }

  /** A blow passes this far from what it is aimed at, metres: a stage distance the camera does not show. */
  export const MISS = { type: "miss", clearance: 0.12 } as const satisfies AutoMovieMotionHumanStrike.INamedBlow["outcome"];

  /**
   * Whom a blow goes to and how it ends, for any named blow.
   *
   * @param entity The one it goes to.
   * @param region Where it goes.
   * @param outcome How it ends; a stop at the contact when absent.
   * @returns The blow's inputs.
   */
  export function hit(
    entity: string,
    region: AutoMovieHumanoidRegion,
    outcome: AutoMovieMotionHumanStrike.INamedBlow["outcome"] = { type: "stop" },
  ): Pick<AutoMovieMotionHumanStrike.INamedBlow, "target" | "outcome"> {
    return { target: site(entity, region), outcome };
  }

  /**
   * A defence against one blow.
   *
   * @param kind The defence.
   * @param performer The attacker.
   * @param action The blow's anchor.
   * @param region The defender's own region under attack.
   * @returns The defence's inputs.
   */
  export function against(
    kind: IAutoMovieMotionHumanDefend.Kind,
    performer: string,
    action: string,
    region: AutoMovieHumanoidRegion,
  ): SceneBuildTypes.ActionParams<"defend"> {
    return { kind, against: { performer, action }, region };
  }

  /**
   * A defence that follows the defender's own action, opened as the blow is
   * launched, so that a combination is met in time rather than late.
   *
   * @param kind The defence.
   * @param performer The attacker.
   * @param action The blow's anchor.
   * @param region The defender's own region under attack.
   * @returns The defence.
   */
  export function answer(
    kind: IAutoMovieMotionHumanDefend.Kind,
    performer: string,
    action: string,
    region: AutoMovieHumanoidRegion,
  ): SceneBuild.Action {
    return SceneBuild.act("defend", against(kind, performer, action, region), {
      sync: { of: action, event: "launch" },
    });
  }

  /**
   * Both palms behind a partner's neck.
   *
   * @param partner The one held.
   * @param hold Seconds the hold stands.
   * @returns The clinch's inputs.
   */
  export function clinch(partner: string, hold: number): SceneBuildTypes.ActionParams<"clinch"> {
    return {
      partner,
      approach: 0.35,
      hold,
      withdraw: 0.35,
      holds: [
        { kind: "bear", effector: { type: "hand", side: "left", surface: "palm" }, on: site(partner, "nape") },
        { kind: "bear", effector: { type: "hand", side: "right", surface: "palm" }, on: site(partner, "nape") },
      ],
    };
  }

  /**
   * A boxer's stance and closed guard: both gloves before the cheeks, nearer to
   * each other than the open guard that the fighter's motions bring.
   *
   * @todo Waits for `AutoMovieMotionHumanStrike.fightingGuard` to name a boxer's
   *   guard. Then its name replaces the gloves here.
   */
  export const BOXING: {
    lead: AutoMovieHumanSide;
    gloves: AutoMovieMotionHumanGuard.IHold<string>["targets"];
  } = {
    ...ORTHODOX,
    gloves: {
      left: { lead: glove("left", true), rear: glove("right", false) },
      right: { lead: glove("right", true), rear: glove("left", false) },
    },
  };

  function glove(side: AutoMovieHumanSide, leads: boolean): AutoMovieMotionHumanGuard.IGlove {
    const head: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };
    const shoulder: IAutoMovieMotionFrameTarget = { type: "link", link: `${side}UpperArm` };
    const ear: IAutoMovieMotionFrameTarget = { type: "site", site: side === "left" ? "earLeft" : "earRight" };
    const jaw: IAutoMovieMotionFrameTarget = { type: "site", site: side === "left" ? "jawLeft" : "jawRight" };
    const outward: 1 | -1 = side === "left" ? 1 : -1;
    return {
      fist: {
        type: "proportional",
        of: head,
        axes: "heading",
        x: { from: ear, shares: { forearmRadius: (leads ? -0.5 : 0.5) * outward } },
        y: { from: { type: "between", a: ear, b: jaw } },
        z: { from: jaw, shares: { forearmRadius: 1.5, forearm: 0.25 } },
      },
      elbow: {
        type: "proportional",
        of: head,
        axes: "heading",
        x: { from: shoulder },
        y: { from: shoulder, shares: { upperArm: -0.8 } },
        z: { from: shoulder, shares: { upperArm: 0.5 } },
      },
    };
  }
}
