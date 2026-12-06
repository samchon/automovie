import {
  AutoMovieEnginePerformance,
  AutoMovieEngineShot,
  AutoMovieEngineShotContract,
} from "@automovie/engine";
import {
  type IAutoMovieActorContext,
  type IAutoMovieBeatEndActorState,
  type IAutoMovieBeatEndState,
  type IAutoMovieDefinedShotContract,
  type IAutoMovieGait,
  type IAutoMovieMotion,
  type IAutoMovieShotProgram,
  type IAutoMovieSkeleton,
  type IAutoMovieStage,
  type IAutoMovieStageActor,
  type IAutoMovieStageSupportWindow,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { makeBlockingWrite } from "../../../../tooling/test-runner/src/support/engine/makeBlockingWrite";
import { makePerformanceWrite } from "../../../../tooling/test-runner/src/support/engine/makePerformanceWrite";
import { makeScriptWrite } from "../../../../tooling/test-runner/src/support/engine/makeScriptWrite";
import { makeStagingWrite } from "../../../../tooling/test-runner/src/support/engine/makeStagingWrite";
import { createSkeleton } from "../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { levelSupportFloor } from "../../../../tooling/test-runner/src/support/engine/levelSupportFloor";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Actor ground follows a named floor and crossing on the normal shot path.
 *
 * Scenarios:
 * 1. Two characters share a plan path at levels zero and three. The lower one reaches its threshold at the instant it opens.
 * 2. The lower foot resumes its last pin on the next beat, then a suspended window releases static support.
 * 3. A nonwalkable patch and entering before the threshold opens report distinct admission failures.
 * 4. A gait plants during its first cycle and loses support in its second cycle when the assigned floor is three metres below the feet.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Exercises level-scoped ground on overlapping floors, a timed threshold, a resumed plant and a suspended beat. Checks admission refusals for blocked or premature passage and a gait that loses support on its later cycle.
 * @evidence contracts/development/testing.md#behavioral-verification Runs normal staging, real gait synthesis and performance through defineShot/compileDefinedShot. Checks actual motion keys, root heights, continuity plants, and typed diagnostics. Global topmost selection cannot satisfy the lower actor's height.
 * @evidence contracts/development/testing.md#independent-expectations The two constant floors are three metres apart, the moving endpoints are authored, and the lower seam is 0.13 m; no height query supplies the expected values. The rig is a synthetic leg for a portable support oracle rather than a claim about human stair biomechanics.
 */
export function test_location_level_support(): void {
  const crossing: readonly IAutoMovieStageSupportWindow[] = [
    { from: 0, surfaces: ["path"] },
    { from: 0.52, surfaces: ["threshold", "room"] },
    { from: 0.7, surfaces: ["room"] },
  ];
  const first = compileSupport(stageOf(crossing, 0), 0.25);
  if (first.success === false)
    throw new Error(JSON.stringify(first.diagnostics));
  const lower: IAutoMovieBeatEndActorState =
    first.continuity.closing.actors.find(
      (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "knightA",
    )!;
  const upper: IAutoMovieBeatEndActorState =
    first.continuity.closing.actors.find(
      (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "knightB",
    )!;
  TestValidator.predicate(
    "both roots reach the same XZ at their own levels",
    vclose(lower.transform.translation, { x: 0.25, y: 0, z: 0 }) &&
      vclose(upper.transform.translation, { x: 0.25, y: 3, z: 0 }),
  );
  const lowerPin: IAutoMovieVector3 | undefined =
    lower.footPlants?.[0]?.position;
  const upperPin: IAutoMovieVector3 | undefined =
    upper.footPlants?.[0]?.position;
  TestValidator.predicate(
    "each foot is planted on its own selected floor",
    lowerPin !== undefined &&
      lowerPin.x >= 0.16 &&
      nclose(lowerPin.y, 0) &&
      upperPin !== undefined &&
      nclose(upperPin.y, 3),
  );
  TestValidator.predicate(
    "off-grid scope change has an exact motion sample",
    first.source.motions.some((motion: IAutoMovieMotion): boolean =>
      motion.keyframes.some(
        (frame: IAutoMovieMotion["keyframes"][number]): boolean =>
          frame.time === 0.7,
      ),
    ),
  );

  const next = compileSupport(
    stageOf(
      [
        { from: 0, surfaces: ["room"] },
        { from: 0.65, surfaces: [] },
      ],
      0.25,
    ),
    0.4,
    { previous: first.continuity.closing },
  );
  if (next.success === false) throw new Error(JSON.stringify(next.diagnostics));
  const opening = next.continuity.opening.actors.find(
    (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "knightA",
  )!;
  const closing = next.continuity.closing.actors.find(
    (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "knightA",
  )!;
  TestValidator.predicate(
    "resumption keeps the world pin through the cut",
    lowerPin !== undefined &&
      opening.footPlants?.[0] !== undefined &&
      vclose(opening.footPlants[0].position, lowerPin),
  );
  TestValidator.predicate(
    "an explicit carrier window ends static planting",
    (closing.footPlants?.length ?? 0) === 0,
  );

  const unavailable = compileSupport(
    stageOf([{ from: 0, surfaces: ["blocked"] }], 0),
    0.25,
  );
  TestValidator.predicate(
    "nonwalkable support names the stage reference",
    unavailable.success === false &&
      unavailable.diagnostics.some(
        (issue): boolean =>
          issue.phase === "stage" &&
          issue.path === "$input.actors[0].support[0].surfaces[0]",
      ),
  );
  const uncovered = compileSupport(stageOf(crossing, 0, 0.65), 0.25);
  TestValidator.predicate(
    "a closed threshold names the performing actor",
    uncovered.success === false &&
      uncovered.diagnostics.some(
        (issue): boolean =>
          issue.phase === "performance" &&
          issue.path === '$compiled["knightA"].support',
      ),
  );

  const wrongLevel: IAutoMovieStage = stageOf(
    [
      { from: 0, surfaces: ["upper"] },
      { from: 1, surfaces: ["room"] },
    ],
    0,
  );
  wrongLevel.actors[0]!.position.y = 3;
  const aboveFloor = compileSupport(wrongLevel, 0.5, { seconds: 2 });
  TestValidator.predicate(
    "a second scoped cycle must reach its floor even after planting on the first",
    aboveFloor.success === false &&
      aboveFloor.diagnostics.some(
        (issue): boolean =>
          issue.phase === "performance" &&
          issue.path === '$compiled["knightA"].support' &&
          issue.fact.includes("full gait cycle must meet"),
      ),
  );
}

/** Input scope fixtures use two world heights and a split lower floor. */
function stageOf(
  support: readonly IAutoMovieStageSupportWindow[],
  start: number,
  availableStart: number = 0.52,
): IAutoMovieStage {
  return makeStagingWrite({
    actors: [
      {
        node: "knightA",
        facingDeg: 0,
        position: { x: start, y: 0, z: 0 },
        support,
      },
      {
        node: "knightB",
        facingDeg: 0,
        position: { x: start, y: 3, z: 0 },
        support: [{ from: 0, surfaces: ["upper"] }],
      },
    ],
    space: {
      id: "hall",
      surfaces: [
        levelSupportFloor("path", -1, 0.13, 0),
        { ...levelSupportFloor("threshold", 0.13, 0.16, 0), availableStart },
        levelSupportFloor("room", 0.16, 1, 0),
        levelSupportFloor("upper", -1, 1, 3),
        levelSupportFloor("blocked", 2, 4, 4),
      ],
      walkable: ["path", "threshold", "room", "upper"],
    },
  });
}

/** Compile the actual staged walk and frame actions against a bent-leg fixture. */
function compileSupport(
  stage: IAutoMovieStage,
  targetX: number,
  {
    previous,
    seconds = 1,
  }: { previous?: IAutoMovieBeatEndState; seconds?: number } = {},
): ReturnType<typeof AutoMovieEngineShotContract.compileDefinedShot> {
  const rig: IAutoMovieSkeleton = createSkeleton();
  rig.bones.find(
    (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
      bone.bone === "leftLowerLeg",
  )!.rest.translation.z = 0.4;
  rig.bones.push({
    bone: "leftFoot",
    parent: "leftLowerLeg",
    rest: {
      translation: { x: 0, y: -0.52, z: -0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  });
  const walk: IAutoMovieGait = { name: "walk", period: 1, limbs: [] };
  const contexts: Map<string, IAutoMovieActorContext> = new Map(
    stage.actors.map(
      (actor: IAutoMovieStageActor): [string, IAutoMovieActorContext] => [
        actor.node,
        {
          skeleton: rig.id,
          rig,
          gaits: [walk],
          position: actor.position,
          facingDeg: actor.facingDeg,
          speed: 0.25,
          eyeHeight: 1.6,
          restPose: makePose([]),
        },
      ],
    ),
  );
  const positions: Map<string, IAutoMovieVector3> = new Map(
    stage.actors.map(
      (actor: IAutoMovieStageActor): [string, IAutoMovieVector3] => [
        actor.node,
        actor.position,
      ],
    ),
  );
  const shotContract: IAutoMovieDefinedShotContract = {
    beat: "beat-1",
    durationSeconds: seconds,
    participants: [
      { kind: "actor", id: "knightA" },
      { kind: "actor", id: "knightB" },
    ],
    opening: [],
    closing: [],
    events: [],
    camera: {
      intent: "Read the lower path.",
      requiredSubjects: ["knightA"],
      maxOcclusionRatio: 0.2,
    },
    reviewFrames: [{ id: "middle", time: seconds / 2, passes: ["beauty"] }],
  };
  return AutoMovieEngineShotContract.compileDefinedShot({
    shot: AutoMovieEngineShot.defineShot("level-support", {
      scene: stage.scene.id,
      contract: shotContract,
      build: (): IAutoMovieShotProgram => ({
        script: makeScriptWrite(),
        stage,
        actors: stage.actors.map(
          (
            actor: IAutoMovieStageActor,
          ): IAutoMovieShotProgram["actors"][number] => ({
            node: actor.node,
            model: actor.node,
            speed: 0.25,
            eyeHeight: 1.6,
          }),
        ),
        blocking: makeBlockingWrite({
          duration: seconds,
          actors: stage.actors.map(
            (
              actor: IAutoMovieStageActor,
            ): IAutoMovieShotProgram["blocking"]["actors"][number] => ({
              node: actor.node,
              beats: "Cross the floor.",
            }),
          ),
          camera: {
            framing: "full",
            move: "static",
            on: { kind: "node", node: "knightA" },
          },
        }),
        performance: makePerformanceWrite({
          duration: seconds,
          draft: [
            ...stage.actors.map(
              (
                actor: IAutoMovieStageActor,
              ): IAutoMovieShotProgram["performance"]["draft"][number] => ({
                verb: "locomote",
                actor: actor.node,
                start: 0,
                duration: seconds,
                gait: "walk",
                to: {
                  kind: "point",
                  point: {
                    x: targetX,
                    y: actor.position.y,
                    z: actor.position.z,
                  },
                },
              }),
            ),
            {
              verb: "frame",
              actor: "cam-main",
              start: 0,
              duration: "auto",
              framing: "full",
              move: "static",
              on: { kind: "node", node: "knightA" },
            },
          ],
        }),
        eventSamples: [],
      }),
    }),
    context: undefined,
    runtime: {
      synthesize: AutoMovieEnginePerformance.makeActorSynthesizer(contexts, positions),
      skeleton: (): IAutoMovieSkeleton => rig,
      frameFormat: { width: 1920, height: 1080 },
      previous,
    },
  });
}
