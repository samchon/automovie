import type {
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { surfaceSwimReview } from "../../sport/internal/surfaceSwimReview";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/*
 * Capture cases of the stock scene templates, each the runnable example a
 * production review starts from:
 *
 * - `scene-surface-recovery`: a dog paddle falters and recovers into a float;
 *   its metrics are the waterline review samples at the falter's `dip` and
 *   `breath`, both sides of the join and the settle.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function sceneTemplateCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  return bodies.flatMap((id: string): IMotionCaptureCase[] => {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    return [
      attempt(
        `scene-surface-recovery${suffix}`,
        (): IMotionCaptureCase =>
          surfaceRecovery(id, `scene-surface-recovery${suffix}`),
      ),
    ];
  });
}

const WATER: number = 0.8;
const STEP: number = 1 / 240;

// A case that refuses is reported as its refusal, not dropped.
function attempt(
  name: string,
  build: () => IMotionCaptureCase,
): IMotionCaptureCase {
  try {
    return build();
  } catch (error: unknown) {
    return FamilyCaseKit.refused(name, error);
  }
}

function surfaceRecovery(id: string, name: string): IMotionCaptureCase {
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: name,
      performers: [
        {
          subject: "a",
          body: who.body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .swim({ kind: "dogPaddle", count: 1, water: WATER }, "paddle")
        .swim({ kind: "falter", water: WATER }, "slip")
        .swim({ kind: "float", count: 1, water: WATER }, "recovery").node,
    });
  const dip: number = performance.instant({ of: "slip", event: "dip" });
  const breath: number = performance.instant({ of: "slip", event: "breath" });
  const join: number = performance.instant({ of: "recovery", event: "start" });
  const samples: IAutoMovieMotionHumanSwim.IWaterline[] =
    surfaceSwimReview(
      who.body,
      (seconds: number): ReturnType<AutoMovieMotionHumanPerformance["bones"]> =>
        performance.bones("a", seconds),
      WATER,
      [dip, breath, join - STEP, join + STEP, performance.duration - STEP],
    );
  const [atDip, atBreath, before, after, settle]: readonly (
    | IAutoMovieMotionHumanSwim.IWaterline
    | undefined
  )[] = samples;
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.25, [
      [dip, "dip"],
      [breath, "breath"],
      [join, "join"],
    ]),
    performers: [FamilyCaseKit.figure(performance, who.man, "a")],
    metrics: { waterline: samples },
    verdicts: [
      {
        name: "the falter dips the mouth and breathes above the water",
        passed: atDip!.mouth < 0 && atBreath!.mouth > 0.015,
        detail: `mouth ${(atDip!.mouth * 1000).toFixed(1)} mm at dip, ${(atBreath!.mouth * 1000).toFixed(1)} mm at breath`,
      },
      {
        name: "the join keeps the pelvis and mouth continuous",
        passed:
          Math.abs(before!.pelvis - after!.pelvis) < 0.018 &&
          Math.abs(before!.mouth - after!.mouth) < 0.018,
        detail: `pelvis ${(Math.abs(before!.pelvis - after!.pelvis) * 1000).toFixed(1)} mm, mouth ${(Math.abs(before!.mouth - after!.mouth) * 1000).toFixed(1)} mm across the join`,
      },
      {
        name: "the float settles supine with the mouth clear",
        passed: Math.abs(settle!.pitch) < 25 && settle!.mouth > 0.015,
        detail: `pitch ${settle!.pitch.toFixed(1)} degrees, mouth ${(settle!.mouth * 1000).toFixed(1)} mm`,
      },
    ],
  };
}
