import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Prepared playback reads held, articulated, and untouched props independently.
 *
 * Scenarios:
 *
 * 1. A cup held from entry stays in the same frame while the actor stands.
 * 2. The actor's box writer starts at 0.25 s, increases travel at two units per
 *    second through 0.75 s, then leaves its final travel.
 * 3. A rack without a writer stays at rest. Reading out of order or changing
 *    the returned travel record has no effect on later reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States why props are traced: the frame's person read and the scans' reports.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the admission on typed inputs and the span and writer scans on a stored performance under `humanPreparationReads.watch`, recording what each reports.
 * @evidence contracts/development/testing.md#independent-expectations The reports follow from the fixture alone: the actor holds the cup and drives the lid, nobody touches the rack.
 */
export async function test_motions_perform_preparation_prop_reads(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const cup: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "cup",
      AutoMovieArchetypeBox.create({
        width: 0.43, height: 0.33, depth: 0.36, sideHandles: true,
      }),
      { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
    ),
    held: { subject: "actor", side: "right", site: "right" },
  };
  const hinge = testAffordance(
    "lid",
    "hinge",
    { x: 0, y: 1, z: 0 },
    undefined,
    {
      travel: 30,
    },
  );
  const box: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "box", { affordances: [hinge] }, { at: { x: -1, y: 0, z: 0 }, yaw: 0 },
    ),
    articulate: () => ({ affordances: [hinge] }),
  };
  const rack: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "rack",
    { affordances: [] },
    { at: { x: 3, y: 0, z: 0 }, yaw: 0 },
  );
  const chain = AutoMovieMotionHumanChain.subject("actor").play({
    name: "stand",
    params: {},
    template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "drive", length: 1, fixed: true }],
      });
      const motion: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: preparedMotion.part(),
          parts: [],
        });
      return {
        ...motion,
        drives: [{
          prop: "box",
          articulation: "lid",
          travel: { times: [0.25, 0.75], width: 1, degree: 1, coefficients: [0, 2] },
        }],
      };
    },
  });
  const film = new AutoMovieMotionHumanPerformance({
    seed: "preparation-prop-reads",
    performers: [
      {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [cup, box, rack],
    composition: chain.node,
  });
  const held = film.prop("cup");
  const placed = film.prop("rack");
  const travel = film.state("box");
  const untouched = film.state("rack");
  const initial: IAutoMovieRigidTransform = held(0);
  for (const [seconds, expected] of [
    [0, undefined],
    [0.25, 0],
    [0.5, 0.5],
    [0.75, 1],
    [1, 1],
    [0.5, 0.5],
  ] as const) {
    const current: number | undefined = travel(seconds).lid;
    TestValidator.predicate(
      "articulation follows the clipped writer and retains its endpoint",
      expected === undefined
        ? current === undefined
        : current !== undefined && nclose(current, expected),
    );
    TestValidator.predicate(
      "the held cup remains seated",
      vclose(held(seconds).position, initial.position),
    );
    TestValidator.predicate(
      "the rack stays at its rest",
      vclose(placed(seconds).position, rack.frame.position),
    );
    TestValidator.equals(
      "the rack has no articulation writer",
      untouched(seconds),
      {},
    );
  }
  travel(0.5).lid = -1;
  TestValidator.predicate(
    "returned travel is a fresh record",
    nclose(travel(0.5).lid!, 0.5),
  );
}
