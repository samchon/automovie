import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanAquatic, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { planAquaticPaddle } from "../../watercraft/planAquaticPaddle";
import { planAquaticSail } from "../../watercraft/planAquaticSail";

import { race as aquaticPoolRace } from "../../pool-transitions/aquatic-pool/race";
import { dive as aquaticDiveDive } from "../../pool-transitions/aquatic-dive/dive";
import { plan as aquaticPoloPlan } from "../../water-polo/aquatic-polo/plan";
import { artistic as aquaticTeamArtistic } from "../../aquatic-ensemble/aquatic-team/artistic";
import { plan as aquaticScullPlan } from "../../aquatic-ensemble/aquatic-scull/plan";
import { plan as aquaticExitPlan } from "../../pool-transitions/aquatic-exit/plan";
import { plan as aquaticDistressPlan } from "../../aquatic-rescue/aquatic-distress/plan";
import { rescuer as aquaticRescueRescuer } from "../../aquatic-rescue/aquatic-rescue/rescuer";
import { towed as aquaticRescueTowed } from "../../aquatic-rescue/aquatic-rescue/towed";
import { plan as aquaticEdgeExitPlan } from "../../pool-transitions/aquatic-edge-exit/plan";
import { rescuer as aquaticLiftOutRescuer } from "../../pool-transitions/aquatic-lift-out/rescuer";
import { lifted as aquaticLiftOutLifted } from "../../pool-transitions/aquatic-lift-out/lifted";
import { plan as aquaticFinPlan } from "../../surface-swim/aquatic-fin/plan";

/**
 * Plan a pool, paired rescue, swimming, or small-craft sequence.
 *
 * The action uses elapsed seconds from its scheduled start. Named performer
 * and prop reads use the matching film seconds. `water` is the horizontal
 * world height in metres and defaults to zero. An omitted `phase` starts at
 * zero. The range for an authored phase is [0, 1].
 *
 * A rescuer and the towed performer name each other in `partner` and the same
 * world destination in `at`. A direct deck exit uses the `edge` on the named
 * support and its material `deckFace` when available. Fin actions require the
 * named prop's `blade` width and depth.
 *
 * @param context Entered pose, body, film start, parameters, and scene
 *   readers.
 * @returns The sequence's duration, posture reader, cues and contact data.
 * @throws {AutoMovieMotionHumanRefusal} For an out-of-range phase or a
 *   branch-specific staging, contact, or reach refusal.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAquatic.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const water: number = context.params.water ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "phase",
    context.params.ratio ?? 0,
    0,
    1,
  );
  switch (context.params.kind) {
    case "crawlStartTurn":
    case "breaststrokeStartTurn":
      return aquaticPoolRace(context, water, context.params.kind);
    case "springboardDive":
      return aquaticDiveDive(context, water);
    case "waterPolo":
      return aquaticPoloPlan(context, water);
    case "artisticSwim":
      return aquaticTeamArtistic(context, water);
    case "doubleScull":
      return context.params.station === undefined
        ? planAquaticPaddle(context, context.params.kind)
        : aquaticScullPlan(context, context.params.station);
    case "canoeStroke":
    case "kayakStroke":
      return planAquaticPaddle(context, context.params.kind);
    case "sailTack":
    case "sailAbort":
      return planAquaticSail(context, context.params.kind === "sailAbort");
    case "waterExit":
      return aquaticExitPlan(context, water);
    case "distress":
      return aquaticDistressPlan(context, water);
    case "rescueTow":
      return aquaticRescueRescuer(context, water);
    case "towed":
      return aquaticRescueTowed(context, water);
    case "edgeExit":
      return aquaticEdgeExitPlan(context, water);
    case "liftOut":
      return aquaticLiftOutRescuer(context, water);
    case "liftedOut":
      return aquaticLiftOutLifted(context, water);
    case "finSwim":
    case "duckDive":
    case "snorkel":
      return aquaticFinPlan(context, water, context.params.kind);
  }
}
