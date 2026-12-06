import { AutoMovieEngineShotContract } from "@automovie/engine";
import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieShotPredicate,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createFilmFacadeTransform as transform } from "../../../../tooling/test-runner/src/support/engine/createFilmFacadeTransform";
import { shotContractFixture } from "../../../../tooling/test-runner/src/support/engine/shotContractFixture";

/**
 * Shot grading binds motion once and keeps the first compile result for each id.
 *
 * Scenarios:
 * 1. A performance offset holds the actor's first root and angle, then reads the
 *    motion midpoint at shot end. A later motion with the same id is ignored.
 * 2. An absent motion and an empty first motion fail only their own predicates.
 *    An explicit held performance overrides the staged motion on its node.
 * 3. Grading reads each unrelated motion id once, including with an absent id
 *    that requires searching the whole registry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify source order, performance overrides, the offset clock, and the distinction between missing and present but unsampleable motion.
 * @evidence contracts/development/testing.md#behavioral-verification Grades real compiled nodes and clips with the public shot contract and observes measured roots, measured joint angles, refusals, and immutable registry ids read by preparation.
 * @evidence contracts/development/testing.md#independent-expectations A half-second offset leaves the closing read halfway between roots 0 and 2 metres and angles 10 and 30 degrees. The duplicate fixture would give other values, and neither missing nor empty motion supplies a sample.
 */
export function test_engine_film_shot_motion_registry(): void {
  const rig: IAutoMovieSkeleton = {
    id: "rig",
    bones: [
      { bone: "hips", parent: null, rest: transform(0, 0, 0), constraint: null },
    ],
  };
  function key(time: number, x: number, flexion: number): IAutoMovieKeyframe {
    return {
      time,
      pose: {
        skeleton: rig.id,
        root: transform(x, 0, 0),
        joints: [{ bone: "hips", flexion, abduction: null, twist: null }],
      },
      expression: null,
      easing: "linear",
      bezier: null,
    };
  }
  const move: IAutoMovieMotion = {
    id: "move",
    skeleton: rig.id,
    duration: 1,
    loop: "none",
    keyframes: [key(0, 0, 10), key(1, 2, 30)],
  };
  function node(id: string, motion: string, x: number = 0): IAutoMovieSceneNode {
    return {
      id,
      model: "model",
      transform: transform(x, 0, -10),
      pose: null,
      motion,
    };
  }
  function angle(value: number): IAutoMovieShotPredicate {
    return {
      kind: "joint-angle",
      actor: "actor",
      bone: "hips",
      axis: "flexion",
      operator: "==",
      value,
      tolerance: 1e-9,
    };
  }
  function position(id: string, value: number): IAutoMovieShotPredicate {
    return {
      kind: "position",
      subject: { kind: "node", id },
      axis: "x",
      operator: "==",
      value,
      tolerance: 1e-9,
    };
  }
  const unusedCount: number = 24;
  let unusedIdReads: number = 0;
  const unrelated: IAutoMovieMotion[] = Array.from(
    { length: unusedCount },
    (_, index: number): IAutoMovieMotion => ({
      ...move,
      get id(): string {
        ++unusedIdReads;
        return `unused-${index}`;
      },
    }),
  );
  const contract = shotContractFixture("motion-registry");
  contract.camera.requiredSubjects = ["actor"];
  contract.opening = [
    {
      id: "start",
      description: "The offset holds the opening pose.",
      predicates: [angle(10), position("actor", 0), position("held", 3)],
    },
  ];
  contract.closing = [
    {
      id: "end",
      description: "Read the actor at clip midpoint and retain the two refusals.",
      predicates: [
        angle(20),
        position("actor", 1),
        position("bad", 0),
        position("absent", 0),
      ],
    },
  ];
  const result = AutoMovieEngineShotContract.realizeShotContract({
    contract,
    production: null,
    frameFormat: { width: 640, height: 360 },
    world: null,
    formations: new Map(),
    skeleton: () => rig,
    compiled: {
      eventSamples: [],
      scene: {
        id: "scene",
        name: null,
        nodes: [
          node("actor", "absent"),
          node("bad", "bad"),
          node("absent", "absent"),
          node("held", "absent", 3),
        ],
        cameras: [
          {
            id: "cam",
            transform: transform(0, 0, 0),
            fovY: 50,
            near: 0.1,
            far: 100,
            depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
          },
        ],
        lights: [],
      },
      motions: [
        move,
        ...unrelated,
        { ...move, keyframes: [key(0, 8, 60), key(1, 8, 60)] },
        { ...move, id: "bad", keyframes: [] },
        { ...move, id: "bad" },
      ],
      shot: {
        id: "motion-registry",
        name: null,
        scene: "scene",
        camera: "cam",
        duration: 1,
        performances: [
          { node: "actor", motion: "move", startOffset: 0.5 },
          { node: "held", motion: null, startOffset: 0 },
        ],
        objectMotions: [],
        cameraMotion: null,
      },
    },
    collisions: [],
  });
  TestValidator.predicate(
    "offset opening, including the held override",
    result.realization.opening[0]!.passed,
  );
  TestValidator.equals(
    "midpoint binds the first result and unavailable clips fail separately",
    result.realization.closing[0]!.predicates.map(({ passed }) => passed),
    [true, true, false, false],
  );
  TestValidator.equals(
    "neither unavailable clip supplied a position",
    result.realization.closing[0]!.predicates
      .slice(2)
      .map(({ actual }) => actual),
    [null, null],
  );
  TestValidator.predicate(
    "other subjects do not block the actor on either camera key",
    result.realization.camera.every(({ passed }) => passed),
  );
  TestValidator.equals(
    "each unrelated id is inspected once",
    unusedIdReads,
    unusedCount,
  );
}
