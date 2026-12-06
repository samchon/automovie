import { AutoMovieEngineBeat } from "@automovie/engine";
import {
  IAutoMovieBeatEndFootPlant,
  IAutoMovieMotion,
  IAutoMovieScene,
  IAutoMovieShot,
  type IAutoMovieBeatEndActorState,
  type IAutoMovieBeatEndState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { joint } from "../../../../tooling/test-runner/src/support/engine/joint";
import { keyframe } from "../../../../tooling/test-runner/src/support/engine/keyframe";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** A one-shot (non-looping) dash whose root advances x = 2t over 1 second. */
const dash: IAutoMovieMotion = {
  ...makeMotion(
    [
      keyframe(
        0,
        makePose([], {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        }),
      ),
      keyframe(
        1,
        makePose([], {
          translation: { x: 2, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        }),
      ),
    ],
    1,
  ),
  id: "dash",
};

const scene: IAutoMovieScene = {
  id: "scene",
  name: null,
  nodes: [
    {
      id: "hero",
      model: "hero",
      transform: IDENTITY_TRANSFORM,
      motion: null,
      pose: null,
    },
    {
      id: "guard",
      model: "guard",
      transform: IDENTITY_TRANSFORM,
      motion: null,
      pose: makePose([joint("leftLowerArm", { flexion: 45 })]),
    },
  ],
  cameras: [],
  lights: [],
};

/**
 * A one-shot snapshot carries velocity until the clip end and selects supplied
 * active plants and rider mounts. Actors without motion-derived state keep
 * nullable phase and velocity.
 *
 * Scenarios:
 *
 * 1. A non-looping clip mid-flight (0.5 s of 1 s): gaitPhase null (no cycle),
 *    rootVelocity = the clip's true 2 m/s.
 * 2. At the exact 1 s cut, the non-looping clip keeps its incoming 2 m/s left-hand
 *    velocity.
 * 3. The same clip past its end (2 s > 1 s) clamps and holds at zero velocity.
 * 4. A held actor: gaitPhase, rootVelocity, footPlants, and mount all null.
 * 5. Plants carry the latest active run per foot: a run beginning exactly at the
 *    cut supersedes an earlier overlapping run, a run ending exactly at the cut
 *    remains active, equal starts go to the later input, and past/future runs
 *    are filtered.
 * 6. No plant entry for a node, an empty entry, and an entry with only past/future
 *    runs all yield null.
 * 7. A staged mount is carried onto its rider; unmounted actors get null.
 * 8. Duplicated plant/mount node entries throw loudly.
 * 9. A degenerate zero-duration looping clip has no cycle to resume (null phase,
 *    zero velocity) instead of dividing by its empty period.
 * 10. A performance that starts exactly at shot end (local time 0) has an empty
 *     velocity window: zero, not NaN.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state incoming and clamped velocity, active foot-plant boundaries and tie rules, mounted and absent state and duplicate-data refusals.
 * @evidence contracts/development/testing.md#behavioral-verification The test samples prepared beat-end snapshots with a one-shot clip and supplied simulation data. It inspects velocities, phase, held state, plants and mount records and calls the same owner with malformed duplicate inputs.
 * @evidence contracts/development/testing.md#independent-expectations A two-metre move over one second gives 2 m/s before and at the cut, then a held zero once time lies beyond its end. Input run endpoints and ordering identify active and later-equal-start plants. A zero-duration cycle or zero-width velocity window supplies no motion interval.
 */
export function test_engine_film_beat_end_sim_state(): void {
  const flight: IAutoMovieBeatEndActorState =
    AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(0.5),
      motions: [dash],
    }).actors[0]!;
  TestValidator.equals("one-shot clip has no phase", flight.gaitPhase, null);
  TestValidator.predicate(
    "one-shot velocity mid-flight",
    vclose(flight.rootVelocity!, { x: 2, y: 0, z: 0 }, 1e-9),
  );

  const atCut: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd(
    {
      beat: "beat-1",
      scene,
      shot: shotOf(1),
      motions: [dash],
    },
  ).actors[0]!;
  TestValidator.predicate(
    "one-shot velocity at the exact cut uses the incoming left derivative",
    vclose(atCut.rootVelocity!, { x: 2, y: 0, z: 0 }, 1e-9),
  );

  const ended: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd(
    {
      beat: "beat-1",
      scene,
      shot: shotOf(2),
      motions: [dash],
    },
  ).actors[0]!;
  TestValidator.equals("ended clip has no phase", ended.gaitPhase, null);
  TestValidator.predicate(
    "ended clip holds still",
    vclose(ended.rootVelocity!, { x: 0, y: 0, z: 0 }),
  );

  const withData: IAutoMovieBeatEndState = AutoMovieEngineBeat.resolveBeatEnd({
    beat: "beat-1",
    scene,
    shot: shotOf(2),
    motions: [dash],
    mounts: [{ node: "hero", binding: { parent: "horse", bone: "spine" } }],
    plants: [
      {
        node: "hero",
        plants: [
          plant("leftFoot", 2, 3),
          plant("leftFoot", 1.2, 1, 2.1),
          plant("leftFoot", 0.1, 8),
          plant("rightFoot", 1.6, 7),
          plant("rightFoot", 2, 4, 2),
          plant("rightFoot", 2, 2, 2),
          plant("rightFoot", 99, 9),
        ],
      },
      { node: "guard", plants: [] },
    ],
  });
  const hero: IAutoMovieBeatEndActorState = withData.actors[0]!;
  const guard: IAutoMovieBeatEndActorState = withData.actors[1]!;

  TestValidator.equals("guard is held", guard.motion, null);
  TestValidator.equals("held actor has no phase", guard.gaitPhase, null);
  TestValidator.equals("held actor has no velocity", guard.rootVelocity, null);
  TestValidator.equals("empty plant entry yields null", guard.footPlants, null);
  TestValidator.equals("unmounted actor has no mount", guard.mount, null);

  TestValidator.equals(
    "latest active plant per foot carried with inclusive cut bounds",
    hero.footPlants?.map(
      (value: IAutoMovieBeatEndFootPlant): IAutoMovieBeatEndFootPlant["foot"] =>
        value.foot,
    ),
    ["leftFoot", "rightFoot"],
  );
  const expectedPlants: readonly IAutoMovieBeatEndFootPlant[] = [
    plant("leftFoot", 2, 3),
    plant("rightFoot", 2, 2, 2),
  ];
  for (const [index, expected] of expectedPlants.entries()) {
    const actual: IAutoMovieBeatEndFootPlant | undefined =
      hero.footPlants?.[index];
    TestValidator.predicate(
      `plant ${expected.foot} keeps its inclusive times and position`,
      actual !== undefined &&
        nclose(actual.start, expected.start, 1e-12) &&
        nclose(actual.end, expected.end, 1e-12) &&
        vclose(actual.position, expected.position, 1e-12),
    );
  }
  TestValidator.equals("mount carried to its rider", hero.mount, {
    parent: "horse",
    bone: "spine",
  });

  const noData: IAutoMovieBeatEndActorState =
    AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(2),
      motions: [dash],
    }).actors[0]!;
  TestValidator.equals("no plant data yields null", noData.footPlants, null);
  TestValidator.equals("no mount data yields null", noData.mount, null);

  const inactive: IAutoMovieBeatEndActorState =
    AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(2),
      motions: [dash],
      plants: [
        {
          node: "hero",
          plants: [plant("leftFoot", 0.1, 1), plant("rightFoot", 3, 2)],
        },
      ],
    }).actors[0]!;
  TestValidator.equals(
    "past and future plant runs yield no opening pin",
    inactive.footPlants,
    null,
  );

  TestValidator.predicate(
    "duplicated plant node throws",
    throwsError(
      (): IAutoMovieBeatEndState =>
        AutoMovieEngineBeat.resolveBeatEnd({
          beat: "beat-1",
          scene,
          shot: shotOf(2),
          motions: [dash],
          plants: [
            { node: "hero", plants: [] },
            { node: "hero", plants: [] },
          ],
        }),
      'plants for node "hero" are duplicated at props.plants[1].node',
    ),
  );
  TestValidator.predicate(
    "duplicated mount node throws",
    throwsError(
      (): IAutoMovieBeatEndState =>
        AutoMovieEngineBeat.resolveBeatEnd({
          beat: "beat-1",
          scene,
          shot: shotOf(2),
          motions: [dash],
          mounts: [
            { node: "hero", binding: { parent: "horse", bone: "spine" } },
            { node: "hero", binding: { parent: "cart", bone: "hips" } },
          ],
        }),
      'mount for node "hero" is duplicated at props.mounts[1].node',
    ),
  );

  const still: IAutoMovieMotion = {
    ...makeMotion([keyframe(0, makePose([]))], 0, "repeat"),
    id: "dash",
  };
  const degenerate: IAutoMovieBeatEndActorState =
    AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(2),
      motions: [still],
    }).actors[0]!;
  TestValidator.equals(
    "zero-duration loop has no phase",
    degenerate.gaitPhase,
    null,
  );
  TestValidator.predicate(
    "zero-duration loop holds still",
    vclose(degenerate.rootVelocity!, { x: 0, y: 0, z: 0 }),
  );

  const unstarted: IAutoMovieBeatEndActorState =
    AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: {
        ...shotOf(1),
        performances: [{ node: "hero", motion: "dash", startOffset: 1 }],
      },
      motions: [dash],
    }).actors[0]!;
  TestValidator.predicate(
    "a clip at local time 0 has an empty velocity window",
    vclose(unstarted.rootVelocity!, { x: 0, y: 0, z: 0 }),
  );
}

function shotOf(duration: number): IAutoMovieShot {
  return {
    id: "shot:beat-1",
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [{ node: "hero", motion: "dash", startOffset: 0 }],
    objectMotions: [],
    duration,
  };
}

function plant(
  foot: IAutoMovieBeatEndFootPlant["foot"],
  start: number,
  x: number,
  end: number = start + 0.4,
): IAutoMovieBeatEndFootPlant {
  return {
    foot,
    start,
    end,
    position: { x, y: 0, z: 0 },
  };
}
