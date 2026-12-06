import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const SUBJECT: string = "defender";
const SEED: string = "defender";
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const APPROACH: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
const LATERAL: IAutoMovieVector3 = { x: 4, y: 0, z: 3 };
const TARGET: IAutoMovieVector3 = { x: 0, y: 0, z: 11 };

/**
 * Verify the defender's placed walk, cue fit and standing recovery.
 *
 * Scenarios:
 *
 * 1. The approach joins three facing variants of a lateral walk.
 * 2. Both stand-alone pace samples reach the lateral route endpoint. After
 *    the approach the faster walk starts later for the same arrival cue.
 * 3. Standing refuses an airborne sprint cut and joins at the supported
 *    last footfall, before handing off to the recovery walk.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish the facing, pace and support choices on the placed film clock.
 * @evidence contracts/development/testing.md#behavioral-verification Public performance playback exposes the segment ends, cue times, displayed bones and foot contact windows used by the cases.
 * @evidence contracts/development/testing.md#independent-expectations The route coordinates, body rest frame, shared arrival cue and sprint footfall windows determine the expectations.
 */
export async function test_motions_sport_defender_facing_placement(): Promise<void> {
  const performer: IAutoMovieMotionHumanPerformer = await defender();
  facingPlacement(performer);
  speedFit(performer);
  takeoffSupport(performer);
}

/**
 * A sideways walk preserves its incoming defender pose as facing changes.
 *
 * Scenarios:
 *
 * 1. The same approach leads into three sideways routes. At arrival the root
 *    faces the fixed subject, fixed yaw or travel heading respectively.
 * 2. Film playback either side of the placed entry preserves the root and
 *    both displayed hands. The walk starts from the same predecessor pose.
 */
function facingPlacement(performer: IAutoMovieMotionHumanPerformer): void {
  const approach: AutoMovieMotionHumanChain =
    approachRun();
  const cases: readonly [IAutoMovieMotionHumanWalkFacing.IFacing | undefined, number][] = [
    [{ type: "toward", toward: TARGET }, Math.atan2(-4, 8) * 180 / Math.PI],
    [{ type: "yaw", yaw: 0 }, 0],
    [undefined, 90],
  ];
  const baseline = performance(performer, approach);
  const before = baseline.bones(SUBJECT);
  for (const [facing, yaw] of cases) {
    const take = performance(
      performer,
      approach.play(
        sidewaysWalk({
          to: LATERAL,
          ...(facing === undefined ? {} : { facing }),
        }),
      ),
    );
    const slide: IAutoMovieMotionHumanSegment = take.segments(SUBJECT)[1]!;
    TestValidator.predicate(
      "the approach ends at the same placed entry",
      nclose(slide.entryTime, baseline.end, 1e-9),
    );
    const arrival = take.posture(SUBJECT)(slide.end);
    const headingError: number = arrival.yaw - yaw;
    TestValidator.predicate(
      "the walk reaches the authored point and faces the requested direction",
      Math.hypot(arrival.root.x - LATERAL.x, arrival.root.z - LATERAL.z) < 0.02 &&
        Math.abs(headingError - 360 * Math.round(headingError / 360)) < 10,
    );
    checkJoin(take, slide.entryTime);
    const entry: number = slide.entryTime - 1e-4;
    const expected: IAutoMovieResolvedBones = before(entry);
    const observed: IAutoMovieResolvedBones = take.bones(SUBJECT)(entry);
    for (const index of ENTRY_BONES)
      TestValidator.predicate(
        "the facing option leaves predecessor playback unchanged",
        vclose(observed[index]!.worldPosition, expected[index]!.worldPosition, 1e-8),
      );
  }
}

/**
 * A faster lateral fit after an approach lands its arrival on an authored cue.
 *
 * Scenarios:
 *
 * 1. On its own, the lateral walk covers the destination at both pace samples.
 * 2. The same two paces after the approach fit a common arrival cue. The fast
 *    walk takes less time and starts later, and both sample a continuous join.
 */
function speedFit(performer: IAutoMovieMotionHumanPerformer): void {
  const atSlide: IAutoMovieMotionHumanPerformer = {
    ...performer,
    at: APPROACH,
  };
  const route: IAutoMovieVector3 = { x: 1.25, y: 0, z: 3 };
  const arrival: number = 12;
  const cues = { clock: [{ name: "receipt", time: arrival }] };
  const start = AutoMovieMotionHumanChain.subject(SUBJECT);
  const approach = approachRun();
  const starts: number[] = [];
  const left: IAutoMovieVector3 =
    performer.body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const right: IAutoMovieVector3 =
    performer.body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  // The gait closes its footprints about the floor waypoint. At the authored
  // zero yaw the horizontal rest-foot midpoint is already in world axes.
  const expectedRootX: number = route.x - (left.x + right.x) / 2;
  const expectedRootZ: number = route.z - (left.z + right.z) / 2;

  for (const pace of [1, 1.6]) {
    const params = {
      to: route,
      facing: { type: "yaw", yaw: 0 } as const,
      manner: { pace },
    };
    const solo = performance(atSlide, start.play(sidewaysWalk(params)));
    const soloSlide: IAutoMovieMotionHumanSegment = solo.segments(SUBJECT)[0]!;
    const soloArrival: IAutoMovieMotionHumanPosture = solo.posture(SUBJECT)(
      soloSlide.end,
    );
    const miss: number = Math.hypot(
      soloArrival.root.x - expectedRootX,
      soloArrival.root.z - expectedRootZ,
    );
    TestValidator.predicate(
      `the stand-alone walk at pace ${pace} reaches the lateral target (miss ${miss} m)`,
      miss < 0.02,
    );
    const placed = new AutoMovieMotionHumanPerformance({
      seed: SEED,
      performers: [performer],
      cues,
      composition: approach
        .play(sidewaysWalk(params))
        .sync({ of: "clock", event: "receipt", align: "arrive" }).node,
    });
    const slide: IAutoMovieMotionHumanSegment = placed.segments(SUBJECT)[1]!;
    TestValidator.predicate(
      "the fitted walk arrives on the cue",
      nclose(placed.time({ of: "slide", event: "arrive" }), arrival, 1e-6) &&
        nclose(slide.end, arrival, 1e-6),
    );
    checkJoin(placed, slide.entryTime);
    starts.push(slide.entryTime);
  }
  TestValidator.predicate(
    "the faster fit starts later",
    starts[1]! > starts[0]!,
  );
}

/**
 * A standing defense can take over at the sprint's actual last footfall.
 *
 * Scenarios:
 *
 * 1. An early cut into standing lies in a flight gap from the sprint's actual
 *    ground contacts. Placement refuses it with the performer, successor and
 *    last-footfall alternative.
 * 2. Cutting at the named footfall continues the displayed pose, and the next
 *    walk begins from supported feet at the end of standing.
 */
function takeoffSupport(person: IAutoMovieMotionHumanPerformer): void {
  const sprint: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    SUBJECT,
  ).play({
    name: "run",
    anchor: "approach",
    template: AutoMovieMotionHumanGait.run,
    params: { to: { x: 0, y: 0, z: 6 }, pace: "sprint" },
  });
  const full: IAutoMovieMotionHumanSegment =
    performance(person, sprint).segments(SUBJECT)[0]!;
  const windows: IAutoMovieMotionHumanPreparedContact[] = full.motion.contacts
    .filter(groundFoot)
    .sort((a, b) => a.start - b.start);
  assert.ok(windows.length > 0, "the sprint has ground support windows");
  let supportedUntil: number = windows[0]!.end;
  let share: number | undefined;
  for (const next of windows.slice(1)) {
    if (next.start - supportedUntil > 0.01) {
      share = (supportedUntil + next.start) / 2;
      break;
    }
    supportedUntil = Math.max(supportedUntil, next.end);
  }
  assert.ok(share !== undefined, "the sprint publishes a flight gap");
  const stand = {
    name: "stand",
    anchor: "set",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.3 },
  } as const;
  assert.throws(
    () =>
      performance(
        person,
        sprint.until({ type: "share", ratio: share }).play(stand),
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "cut" &&
      error.performer === SUBJECT &&
      error.act === "stand" &&
      error.instance === 1 &&
      error.axis === "cut" &&
      typeof error.value === "number" &&
      nclose(error.value, share, 1e-9) &&
      error.feasible?.kind === "alternatives" &&
      error.feasible.values.some((window) => window.includes("lastFootfall")),
  );

  const legal = performance(
    person,
    sprint
      .until({ type: "event", event: "lastFootfall" })
      .play(stand)
      .play(sidewaysWalk({ to: { x: 0, y: 0, z: 7 } })),
  );
  const [, set, recovery] = legal.segments(SUBJECT);
  assert.ok(set && recovery, "standing and recovery both play");
  const plant: number = legal.time({ of: "approach", event: "lastFootfall" });
  const feet = set.context.entry.feet;
  TestValidator.predicate(
    "the named cut happens at the real plant",
    nclose(set.entryTime, plant, 1e-9) && (feet.left.planted || feet.right.planted),
  );
  checkJoin(legal, plant);
  TestValidator.predicate(
    "recovery begins with both feet planted at the preceding segment's end",
    nclose(recovery.entryTime, set.end, 1e-9) &&
      recovery.context.entry.feet.left.planted &&
      recovery.context.entry.feet.right.planted,
  );
  checkJoin(legal, recovery.entryTime);
}

function approachRun(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(SUBJECT).play({
    name: "run",
    anchor: "approach",
    template: AutoMovieMotionHumanGait.run,
    params: { to: APPROACH },
  });
}

function sidewaysWalk(
  params: IAutoMovieMotionHumanWalkParams,
): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanWalkParams> {
  return {
    name: "walk",
    anchor: "slide",
    template: AutoMovieMotionHumanGait.walk,
    params,
  };
}

async function defender(): Promise<IAutoMovieMotionHumanPerformer> {
  return {
    subject: SUBJECT,
    body: await humanFixtureBody("m-average"),
    at: ORIGIN,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
}

function performance(
  performer: IAutoMovieMotionHumanPerformer,
  composition: AutoMovieMotionHumanChain,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: SEED,
    performers: [performer],
    composition: composition.node,
  });
}

function groundFoot(window: IAutoMovieMotionHumanPreparedContact): boolean {
  return (
    window.support.kind === "ground" &&
    (window.part === "leftFoot" || window.part === "rightFoot") &&
    (window.kind === "plant" || window.kind === "pivot")
  );
}

const ENTRY_BONES: readonly number[] = [
  AutoMovieEngineBoneIndex.hips,
  AutoMovieEngineBoneIndex.leftHand,
  AutoMovieEngineBoneIndex.rightHand,
  AutoMovieEngineBoneIndex.leftFoot,
  AutoMovieEngineBoneIndex.rightFoot,
];

function checkJoin(take: AutoMovieMotionHumanPerformance, time: number): void {
  const bones = take.bones(SUBJECT);
  const before: IAutoMovieResolvedBones = bones(time - 1e-4);
  const after: IAutoMovieResolvedBones = bones(time + 1e-4);
  // A 15 m/s limb can travel 3 mm in the 0.2 ms window.
  for (const index of ENTRY_BONES)
    TestValidator.predicate(
      "the displayed hip, hands and feet carry through the join",
      vclose(before[index]!.worldPosition, after[index]!.worldPosition, 0.003),
    );
}
