import type { IAutoMovieMotionHumanScene } from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { HumanAidWalk } from "../../mobility-aids/support-steps/HumanAidWalk";

import type { IAssisted } from "./IAssisted";
import { prepareAidWalk } from "./prepareAidWalk";
import { name as approachName } from "../../motion-vocabulary/choreography/approach/name";
import { prepareHelperApproach } from "./prepareHelperApproach";

/**
 * An aid route: one aid-walk leg, a pause standing with the aid, and an
 * optional second leg. A named helper comes to the actor's chosen side at
 * the pause and offers an open palm; the aid's fitted contacts carry into
 * whatever the actor does next.
 * Parameter chain: The actor's chain, holding the aid.
 * Parameter route: The legs, the pause and the optional helper.
 * Returns: The actor's chain and, with help, the helper's chain.
 */
export function aidRoute<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  route: IAutoMovieMotionHumanScene.IAidRoute,
): IAssisted<Chain> {
  const pause: string = `${route.id}/pause`;
  let actor: Chain = chain
    .play({
      name: HumanAidWalk.name,
      template: prepareAidWalk,
      params: route.before,
      anchor: `${route.id}/before`,
      reads: [route.before.prop],
    })
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: route.pause, sway: 0 },
      anchor: pause,
    });
  if (route.after !== undefined)
    actor = actor.play({
      name: HumanAidWalk.name,
      template: prepareAidWalk,
      params: route.after,
      anchor: `${route.id}/after`,
      reads: [route.after.prop],
    });
  if (route.helper === undefined) return { actor };
  const helper: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    route.helper.subject,
  )
    .play({
      name: approachName,
      template: prepareHelperApproach,
      params: {
        target: { kind: "person", subject: chain.subject, region: "sternum" },
        at: "personal",
        from: route.helper.from,
      },
      anchor: `${route.id}/help`,
      reads: [chain.subject],
    })
    .sync({ of: pause })
    .play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: { kind: "palmsUp" },
    });
  return { actor, helper };
}
