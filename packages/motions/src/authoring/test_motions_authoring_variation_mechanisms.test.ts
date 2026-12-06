import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionSmoothness } from "../../../../tooling/test-runner/src/support/motions/motionSmoothness";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { resolve as humanSkillResolve } from "../internal/striking-timing/human-skill/resolve";

/** The seeds the skill contrast is read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 30 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/** A reach to a cup's handle: distance, width and planned time. */
const REACH = { distance: 0.4, target: 0.03, duration: 0.6 } as const;

/**
 * The skill mechanisms: corrective submovements, freezing and the kinetic
 * chain, speed and accuracy, and anticipation, each monotone in skill, read
 * from its generic range or a discipline's, the same for the same seed, and
 * refused alike for every seed.
 *
 * Scenarios:
 *
 * 1. Submovements: every movement's progress is 0 at its start and exactly 1
 *    at its end, its strokes tile [0, 1] in order; over 30 seeds the novice
 *    makes more submovements, more speed peaks and a movement of greater jerk
 *    cost (`motionSmoothness`) than the elite.
 * 2. The same seed gives the same submovements.
 * 3. Coordination of a 4-segment chain: the novice freezes the distal end
 *    (gain 0.5 at the last segment) and starts every segment at once,
 *    coupled at 0.9; the elite keeps every gain at 1, starts segment i at
 *    i·0.1·T and is coupled at 0.3.
 * 4. Accuracy: each aimed time is Fitts's a + b log2(D / W + 1) with the a and
 *    b read at the skill; the elite's is shorter than the novice's and its
 *    scatter smaller, and each scatter is k D / T over its own time.
 * 5. Anticipation: the elite's quiet eye is Vickers 1996's 0.972 s and the
 *    novice's 0.357 s, the posture's lead longer for the elite.
 * 6. A discipline's own range replaces the generic one: a darts quiet eye of
 *    1.2 s at the elite.
 * 7. Refusals: a negative distance, a zero duration and a chain of 0
 *    segments are refused on `distance`, `duration` and `segments`, the same
 *    for two seeds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each mechanism's monotone direction, its bounds, the discipline override and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads each mechanism through performers' contexts at the two ends of skill and over seeds.
 * @evidence contracts/development/testing.md#independent-expectations The coordination and anticipation values are the generic ranges' ends; the aimed time is Fitts's formula evaluated by hand on the reported intercept and slope; jerk cost is integrated by finite differences on the returned progress.
 */
export async function test_motions_authoring_variation_mechanisms(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = (
    level: "novice" | "elite",
    seed: string = "unit",
  ): IAutoMovieMotionHumanActionContext => ({
    ...motionActionContext(body, {}, { seed }),
    skill: humanSkillResolve({ type: "level", level }, seed),
  });

  // The movement's progress as an effector path along one axis.
  const path = (
    movement: IAutoMovieMotionHumanVariation.IMovement,
  ): ((seconds: number) => IAutoMovieVector3) =>
    (ratio: number): IAutoMovieVector3 => ({
      x: movement.ratio(ratio),
      y: 0,
      z: 0,
    });
  const counts: [number, number] = [0, 0];
  const peaks: [number, number] = [0, 0];
  const costs: [number, number] = [0, 0];
  let tiled: boolean = true;
  for (const seed of SEEDS)
    (["novice", "elite"] as const).forEach((level, side: number): void => {
      const movement = AutoMovieMotionHumanVariation.submovements(context(level, seed), {
        key: "reach",
        ...REACH,
      });
      counts[side]! += movement.strokes.length;
      costs[side]! += motionSmoothness.jerk(path(movement), 0, 1, 1 / 2000);
      peaks[side]! += motionSmoothness.peaks(path(movement), 0, 1, 0.1, 1 / 2000);
      tiled &&=
        movement.ratio(0) === 0 &&
        nclose(movement.ratio(1), 1) &&
        movement.strokes[0]!.start === 0 &&
        movement.strokes.at(-1)!.end === 1 &&
        movement.strokes.every(
          (stroke, i: number): boolean =>
            stroke.start < stroke.end &&
            (i === 0 || stroke.start === movement.strokes[i - 1]!.end),
        );
    });
  TestValidator.predicate(
    "submovements tile the movement and land on the goal",
    tiled,
  );
  TestValidator.predicate(
    "the novice corrects more and moves less smoothly than the elite",
    counts[0] > counts[1] && costs[0] > costs[1] && peaks[0] > peaks[1],
  );
  TestValidator.equals(
    "the same seed gives the same submovements",
    AutoMovieMotionHumanVariation.submovements(context("novice", "x"), { key: "reach", ...REACH }).strokes,
    AutoMovieMotionHumanVariation.submovements(context("novice", "x"), { key: "reach", ...REACH }).strokes,
  );

  const chain = (level: "novice" | "elite") =>
    AutoMovieMotionHumanVariation.coordination(context(level), {
      segments: 4,
      duration: 0.5,
    });
  const novice = chain("novice");
  const elite = chain("elite");
  TestValidator.predicate(
    "the novice freezes and couples; the elite releases and sequences",
    nclose(novice.gains[3]!, 0.5) &&
      novice.delays.every((delay: number): boolean => delay === 0) &&
      nclose(novice.coupling, 0.9) &&
      elite.gains.every((g: number): boolean => g === 1) &&
      elite.delays.every(
        (delay: number, i: number): boolean => nclose(delay, i * 0.1 * 0.5),
      ) &&
      nclose(elite.coupling, 0.3),
  );

  const aim = (level: "novice" | "elite", target: number = REACH.target) =>
    AutoMovieMotionHumanVariation.accuracy(context(level), {
      distance: REACH.distance,
      target,
    });
  const noviceAim = aim("novice");
  const eliteAim = aim("elite");
  TestValidator.predicate(
    "the elite is faster and scatters less; the scatter is k D / T over the time",
    eliteAim.duration < noviceAim.duration &&
      [noviceAim, eliteAim].every(
        (a: IAutoMovieMotionHumanVariation.IAccurate): boolean =>
          nclose(
            a.duration,
            a.uses.find((u) => u.key === "variation.intercept")!.value +
              a.uses.find((u) => u.key === "variation.slope")!.value *
                Math.log2(REACH.distance / REACH.target + 1),
          ),
      ) &&
      eliteAim.scatter < noviceAim.scatter &&
      [noviceAim, eliteAim].every(
        (a: IAutoMovieMotionHumanVariation.IAccurate): boolean =>
        nclose(a.scatter, (a.uses[0]!.value * REACH.distance) / a.duration),
      ),
  );

  const early = (level: "novice" | "elite") =>
    AutoMovieMotionHumanVariation.anticipation(context(level), {});
  TestValidator.predicate(
    "the elite's quiet eye and postural lead are longer",
    nclose(early("elite").gaze, 0.972) &&
      nclose(early("novice").gaze, 0.357) &&
      early("elite").posture > early("novice").posture,
  );

  const darts: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "darts",
    ranges: [],
    mechanisms: {
      quietEye: {
        key: "darts.quietEye",
        novice: 0.5,
        elite: 1.2,
        unit: "s",
        source: { type: "cited", citation: "a test discipline" },
        axis: "anticipation",
      },
    },
  };
  TestValidator.predicate(
    "a discipline's range replaces the generic one",
    nclose(
      AutoMovieMotionHumanVariation.anticipation(context("elite"), { discipline: darts }).gaze,
      1.2,
    ) &&
      nclose(
        AutoMovieMotionHumanVariation.anticipation(
          { ...context("elite"), discipline: darts },
          {},
        ).gaze,
        1.2,
      ),
  );

  const refused = (run: () => unknown): string | undefined => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
      throw error;
    }
    return undefined;
  };
  const axes = (seed: string): (string | undefined)[] => [
    refused(() =>
      AutoMovieMotionHumanVariation.submovements(context("novice", seed), {
        key: "reach",
        ...REACH,
        distance: -1,
      }),
    ),
    refused(() =>
      AutoMovieMotionHumanVariation.submovements(context("novice", seed), {
        key: "reach",
        ...REACH,
        duration: 0,
      }),
    ),
    refused(() =>
      AutoMovieMotionHumanVariation.coordination(context("novice", seed), {
        segments: 0,
        duration: 1,
      }),
    ),
  ];
  TestValidator.equals(
    "refusals on their axes, alike for every seed",
    axes("a"),
    ["distance", "duration", "segments"],
  );
  TestValidator.equals(
    "refusals do not depend on the seed",
    axes("b"),
    axes("a"),
  );
}
