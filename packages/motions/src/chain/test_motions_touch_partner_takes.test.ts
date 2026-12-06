import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A cheek kiss and a shoulder pat between two standing partners, each staged
 * through the public chain.
 *
 * Scenarios, two m-average performers facing each other 0.45 m apart after a
 * 0.4 s stand:
 *
 * 1. `a` kisses `b`'s right cheek: the kiss publishes `ready` (the lips arrive)
 *    before `relax` (they leave), the displayed lips reach the cheek within
 *    5 mm during the hold, and the take passes the take verdicts.
 * 2. `a` pats `b`'s left shoulder: the touch publishes `ready` before `relax`,
 *    and the take passes the take verdicts.
 */
export async function test_motions_touch_partner_takes(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const approach = AutoMovieMotionHumanChain.subject("a").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.4 },
  });

  // 1. The cheek kiss.
  const kissed: AutoMovieMotionHumanPerformance = stage(
    body,
    "kiss",
    approach.play({
      name: "kiss",
      template: AutoMovieMotionHumanTouch.kiss,
      params: { partner: "b", region: "cheekRight" },
    }),
  );
  const held: number = ordered(entryOf(kissed, "kiss"));
  const { mouth, cheekRight } = body.surfaces.regions;
  const mouthBone: IAutoMovieResolvedBone = kissed
    .preparePerformer("a")
    .prepareBones([mouth.bone])(held)[AutoMovieEngineBoneIndex[mouth.bone]]!;
  const cheekBone: IAutoMovieResolvedBone = kissed
    .preparePerformer("b")
    .prepareBones([cheekRight.bone])(held)[AutoMovieEngineBoneIndex[cheekRight.bone]]!;
  const separation: number = AutoMovieEngineVector3.distance(
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(mouth)(
      mouthBone,
    ),
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(cheekRight)(
      cheekBone,
    ),
  );
  TestValidator.predicate(
    `the displayed lips reach the cheek at ${held.toFixed(3)} s (${(separation * 1000).toFixed(1)} mm)`,
    separation <= AutoMovieEngineFilmTolerance.SITE,
  );
  assertTakeClean("the cheek kiss", kissed);

  // 2. The shoulder pat.
  const patted: AutoMovieMotionHumanPerformance = stage(
    body,
    "touch",
    approach.play({
      name: "touch",
      template: AutoMovieMotionHumanTouch.touch,
      params: {
        target: { kind: "person", subject: "b", region: "shoulderLeft" },
        kind: "pat",
      },
    }),
  );
  ordered(entryOf(patted, "touch"));
  assertTakeClean("the shoulder pat", patted);
}

/* Two m-average partners facing each other, `a` acting and `b` standing. */
function stage(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  acting: AutoMovieMotionHumanChain,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: `touch-partner-${seed}`,
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: 0.45 },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [],
    composition: acting.with(
      AutoMovieMotionHumanChain.subject("b").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 4 },
      }),
    ).node,
  });
}

/* `a`'s scheduled action of a capability. */
function entryOf(
  take: AutoMovieMotionHumanPerformance,
  capability: string,
): IAutoMovieScheduleEntry {
  const entry: IAutoMovieScheduleEntry | undefined = take.schedule.entries.find(
    (e: IAutoMovieScheduleEntry): boolean =>
      e.subject === "a" && e.intent.capability === capability,
  );
  TestValidator.predicate(`a ${capability} is scheduled`, entry !== undefined);
  return entry!;
}

/* `ready` comes before `relax`, with a hold between them. */
function ordered(entry: IAutoMovieScheduleEntry): number {
  const at = (name: string): number | undefined =>
    entry.events?.find((e: IAutoMovieScheduleCue): boolean => e.name === name)
      ?.time;
  const ready: number | undefined = at("ready");
  const relax: number | undefined = at("relax");
  TestValidator.predicate(
    `${entry.intent.capability} arrives before it leaves`,
    ready !== undefined && relax !== undefined && ready < relax,
  );
  return (ready! + relax!) / 2;
}
