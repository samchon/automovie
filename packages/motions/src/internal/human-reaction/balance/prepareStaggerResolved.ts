import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";
import { prepareHumanBalanceCentre } from "../../../compose/internal/prepareHumanBalanceCentre";
import {
  prepareAssembleHumanPosture,
} from "../../../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../../../posture/internal/prepareFitHumanPosture";
import { prepareHumanArmSwing } from "../../../posture/internal/prepareHumanArmSwing";
import type { IStaggerResolvedCarriage } from "./IStaggerResolvedCarriage";
import type { IStaggerResolvedSeeds } from "./IStaggerResolvedSeeds";
import type { IStaggerResolvedReader } from "./stagger-resolved/IStaggerResolvedReader";

/**
 * Prepare the poses a stagger's plan reads at its samples: the arms' carriage
 * reads the sample's posture, and each balance pass reads that posture again
 * with the arms let out, or with the root shifted, resolved plainly.
 * Parameter body: The body.
 * Returns: The sample readers.
 */
export function prepareStaggerResolved(
  body: IAutoMovieMotionHumanBody,
): IStaggerResolvedReader {
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body);
  const clear: ReturnType<typeof prepareHumanArmSwing> =
    prepareHumanArmSwing(body, ["left", "right"]);
  const centre: ReturnType<typeof prepareHumanBalanceCentre> =
    prepareHumanBalanceCentre(body);
  return {
    carriage: (
      posture: IAutoMovieMotionHumanPosture,
      before: IStaggerResolvedSeeds | undefined,
    ): IStaggerResolvedCarriage => {
      const assembled: IAutoMovieMotionHumanPosture.IAssembled =
        assemble(posture);

      // The sample before's seeds start this sample's swept fits.
      const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        fit(assembled, undefined, { incumbents: before });
      const cleared: IAutoMovieMotionHumanPosture = clear(posture, seeded.pose);

      // The let-out the swing adds over what the posture writes
      // (`HumanArmSwing.carriage` for one instant).
      function added(arm: "leftUpperArm" | "rightUpperArm"): number {
        return Math.max(
          0,
          (cleared.joints[arm]?.[1] ?? 0) - (posture.joints[arm]?.[1] ?? 0),
        );
      }
      return {
        need: { left: added("leftUpperArm"), right: added("rightUpperArm") },
        seeds: seeded.seeds,
      };
    },
    centre,
  };
}
