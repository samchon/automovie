import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanLadderTreeClimb,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin a wire descent's release and landing plan from a branch hang.
 *
 * Scenarios:
 *
 * 1. A half-second drop after a quarter-second hang keeps both branch grips
 *    until 0.25 s and plants both feet from 0.71 s through 0.75 s.
 * 2. An immediate one-second drop has no grip window and plants both feet
 *    from 0.92 s through 1 s. Both rows end standing.
 * 3. Another seed and tempo preserve the fixed cues and contact windows.
 * 4. A negative hold, an empty flight window and an off-height landing
 *    refuse on the authored hold length, drop length, and landing height.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names held and immediate release, both landing windows, fixed timing across replays and three refusal inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Composes a fixed phase sequence and a wire route through the public authoring commands on a hanging entry carrying two grip supports. Reads the prepared events, contacts, ending base and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Release occurs at the authored start of descent and landing reserves the final eight percent of that phase. The fixed clocks and supplied supports determine the cue and contact windows independently of the prepared output.
 */
export async function test_motions_climbing_ladder_tree_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const placement: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: {
      ...standing.entry.posture.root,
      y: standing.entry.posture.root.y + 0.45,
    },
    joints: {
      ...standing.entry.posture.joints,
      leftUpperArm: [155, 5, 0],
      rightUpperArm: [155, 5, 0],
    },
    limbs: {},
  };
  const branch: IAutoMovieMotionHumanEntryState.ISupport["support"] = {
    kind: "prop",
    subject: "tree",
    point: "branch0",
    carries: false,
  };
  const params: AutoMovieMotionHumanLadderTreeClimb.IBranchDrop = {
    holdSeconds: 0.25,
    dropSeconds: 0.5,
    landingRootHeight: standing.entry.posture.root.y,
  };
  const rows: readonly IDropRow[] = [
    { name: "held release", hold: 0.25, drop: 0.5, land: 0.71, end: 0.75 },
    { name: "immediate release", hold: 0, drop: 1, land: 0.92, end: 1 },
  ];
  const epsilon: number = 1e-9;
  for (const row of rows)
    for (const run of [
      { seed: "first", tempo: 1 },
      { seed: "replay", tempo: 1.5 },
    ]) {
      const label: string = `${row.name} (${run.seed})`;
      const plan: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanLadderTreeClimb.dropFromBranch({
          ...entered(run.seed, run.tempo),
          params: { ...params, holdSeconds: row.hold, dropSeconds: row.drop },
        });
      TestValidator.equals(`${label} ending base`, plan.ends?.kind, "standing");
      TestValidator.equals(`${label} decisive cue`, plan.decisive, "release");
      TestValidator.predicate(
        `${label} end`,
        nclose(plan.end, row.end, epsilon),
      );
      const cues: readonly (readonly [string, number])[] = [
        ["takeoff", row.hold],
        ["release", row.hold],
        ["land", row.land],
        ["arrive", row.end],
      ];
      TestValidator.equals(
        `${label} cue order`,
        plan.events.map(({ name }) => name),
        cues.map(([name]) => name),
      );
      for (const [i, [name, time]] of cues.entries())
        TestValidator.predicate(
          `${label} ${name} at ${time} s`,
          nclose(plan.events[i]!.time, time, epsilon),
        );

      const grips: IAutoMovieMotionHumanPrepared["contacts"] =
        plan.contacts.filter(({ kind }) => kind === "grip");
      const plants: IAutoMovieMotionHumanPrepared["contacts"] =
        plan.contacts.filter(({ kind }) => kind === "plant");
      TestValidator.equals(
        `${label} grip parts`,
        grips.map(({ part }) => part),
        row.hold === 0 ? [] : ["leftHand", "rightHand"],
      );
      for (const grip of grips) {
        TestValidator.equals(`${label} grip support`, grip.support, branch);
        TestValidator.predicate(
          `${label} ${grip.part} grips until release`,
          grip.start === 0 && nclose(grip.end * plan.end, row.hold, epsilon),
        );
      }
      TestValidator.equals(
        `${label} plant parts`,
        plants.map(({ part }) => part),
        ["leftFoot", "rightFoot"],
      );
      TestValidator.predicate(
        `${label} has only the entry grips and landing plants`,
        plan.contacts.length === grips.length + plants.length &&
          plants.every(
            ({ start, end, support }) =>
              nclose(start * plan.end, row.land, epsilon) &&
              end === 1 &&
              support.kind === "ground",
          ),
      );
    }

  const hanging: IAutoMovieMotionHumanActionContext = entered("first", 1);
  TestValidator.equals(
    "negative hold",
    refusal(hanging, { ...params, holdSeconds: -0.01 }),
    ["parameter", "holdSeconds"],
  );
  TestValidator.equals(
    "zero drop",
    refusal(hanging, { ...params, dropSeconds: 0 }),
    ["parameter", "dropSeconds"],
  );
  TestValidator.equals(
    "descending but above standing height",
    refusal(hanging, {
      ...params,
      landingRootHeight: params.landingRootHeight + 0.2,
    }),
    ["parameter", "land"],
  );

  function entered(
    seed: string,
    tempo: number,
  ): IAutoMovieMotionHumanActionContext {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        base: { kind: "hanging" },
        posture: placement,
        supports: [
          { part: "leftHand", kind: "grip", support: branch },
          { part: "rightHand", kind: "grip", support: branch },
        ],
        seed,
        tempo,
      },
    );
    const { entry } = context;
    return {
      ...context,
      entry: {
        ...entry,
        feet: {
          left: { ...entry.feet.left, planted: false },
          right: { ...entry.feet.right, planted: false },
        },
      },
    };
  }
}

interface IDropRow {
  name: string;
  hold: number;
  drop: number;
  land: number;
  end: number;
}

function refusal(
  context: IAutoMovieMotionHumanActionContext,
  params: AutoMovieMotionHumanLadderTreeClimb.IBranchDrop,
): readonly [string | undefined, string | undefined] {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanLadderTreeClimb.dropFromBranch({ ...context, params }),
  );
  return [error?.kind, error?.axis];
}
