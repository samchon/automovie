import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStandingTransitions,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Verify the obstacle crossing template's clock, foot plants and exit cuts.
 *
 * Scenarios:
 *
 * 1. The default right lead lands on the floor on the nominal clock.
 * 2. The left lead lands on a named surface with the whole clock at 1.25 pace.
 * 3. The same obstacle beyond one leg length refuses on the obstacle axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both crossing variants and the distance refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads events and supports from the public standing crossing.
 * @evidence contracts/development/testing.md#independent-expectations Uses the body-height clock and its published contact shares plus the landing's declared support.
 */
export async function test_motions_everyday_standing_transitions_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: ReturnType<typeof AutoMovieArchetypeKerb.create> =
    AutoMovieArchetypeKerb.create({ kind: "kerb", height: 0.1 });
  const kerb: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "kerb",
    model,
    { at: { x: 0, y: 0, z: 0.405 }, yaw: 180, fixed: true },
  );
  const landing: IAutoMovieMotionHumanProp = {
    subject: "landing",
    fixed: true,
    frame: {
      position: { x: 0, y: 0, z: 0.855 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id: "top",
        kind: "surface",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        width: 1,
        depth: 0.9,
      },
    ],
  };
  const rows: readonly IStepOverRow[] = [
    { params: { obstacle: "kerb" }, lead: "right", timeScale: 1 },
    {
      params: {
        obstacle: "kerb",
        lead: "left",
        manner: { pace: 1.25 },
        onto: { prop: "landing", point: "top" },
      },
      lead: "left",
      timeScale: 0.8,
    },
  ];
  // Alexander (1984) gives the similarity rule. The reference time and
  // phase shares are the crossing's provisional staging values.
  const nominal: number = 2.4 * Math.sqrt(body.measure.hipHeight / 0.92909);
  for (const row of rows) {
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanStandingTransitions.stepOver(
        motionActionContext(body, row.params, { props: [kerb, landing] }),
      );
    const duration: number = nominal * row.timeScale;
    assert.ok(nclose(plan.end, duration, 1e-9));
    assert.deepEqual(
      plan.events.map(({ name }): string => name),
      ["leadToeOff", "leadContact", "trailToeOff", "trailContact"],
    );
    assert.ok(
      [0.08, 0.42, 0.5, 0.82].every((share: number, index: number): boolean =>
        nclose(plan.events[index]!.time, share * duration, 1e-9),
      ),
    );
    assert.equal(plan.ends?.kind, "standing");
    assert.deepEqual(plan.interrupts.stand?.[0]?.window, {
      start: "trailContact",
      end: 1,
    });
    assert.deepEqual(plan.interrupts.walk?.[0]?.window, {
      start: "trailContact",
      end: 1,
    });
    const trail: AutoMovieHumanSide = row.lead === "left" ? "right" : "left";
    const plants: readonly ISwingPlants[] = [
      { foot: row.lead, release: 0.08, land: 0.42 },
      { foot: trail, release: 0.5, land: 0.82 },
    ];
    assert.equal(plan.contacts.length, 4);
    for (const { foot, release, land } of plants) {
      const [before, after]: IAutoMovieMotionHumanPreparedContact[] =
        plan.contacts.filter(
          ({ part, kind }): boolean => part === `${foot}Foot` && kind === "plant",
        );
      assert.ok(before && after);
      assert.ok(nclose(before.start, 0) && nclose(before.end, release));
      assert.equal(before.support.kind, "ground");
      assert.ok(nclose(after.start, land) && nclose(after.end, 1));
      if (row.params.onto === undefined) {
        assert.equal(after.support.kind, "ground");
      } else {
        assert.ok(after.support.kind === "prop");
        assert.equal(after.support.subject, "landing");
      }
    }
  }

  const far: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "kerb",
    model,
    {
      at: { x: 0, y: 0, z: body.measure.thigh + body.measure.shank + 0.225 },
      yaw: 180,
      fixed: true,
    },
  );
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanStandingTransitions.stepOver(
        motionActionContext(body, { obstacle: "kerb" }, { props: [far] }),
      ),
  );
  assert.ok(refused);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "obstacle");
}

/** A crossing with its expected first foot and clock scale. */
interface IStepOverRow {
  params: IAutoMovieMotionHumanActionParams["stepOver"];
  lead: AutoMovieHumanSide;
  timeScale: number;
}

/** A foot and the shares that bound its swing between plants. */
interface ISwingPlants {
  foot: AutoMovieHumanSide;
  release: number;
  land: number;
}
