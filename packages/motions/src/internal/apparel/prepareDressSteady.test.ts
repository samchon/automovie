import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../primitives/human/authoring";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { DRESS_INTERRUPTS } from "./DRESS_INTERRUPTS";
import { prepareDressSteady } from "./prepareDressSteady";

/**
 * The compiled steadied branch of `dress` composes as the direct authoring call.
 *
 * Scenarios:
 *
 * 1. Glasses held in the right hand go onto the nose's bridge while the left
 *    index fingertip steadies them at the ear, with the same outcome, events,
 *    contacts and findings either way.
 * 2. A hand that does not hold the item refuses the placement, and the
 *    refusal publishes the same findings and playable prefix either way.
 */
describe("prepareDressSteady", (): void => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  function glasses(): IAutoMovieMotionHumanProp {
    return {
      subject: "glasses",
      frame: { position: { x: 0.2, y: 1.1, z: 0.3 }, rotation: IDENTITY },
      points: {},
      affordances: [{
        id: "wear",
        kind: "handle",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      }],
      shapes: [],
    };
  }

  function occurrence(
    body: IAutoMovieMotionHumanBody,
    holds: Partial<Record<AutoMovieHumanSide, string>>,
  ): IOccurrence {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      props: [glasses()],
      holds,
      seed: "dress-steady",
    });
    const timed: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanPhases.sequenceResult<string, "ready">(context, {
        phases: [
          { name: "approach", length: 0.4, fixed: true, event: false },
          { name: "strokeStart", length: 0.3, fixed: true },
          { name: "stroke", length: 0.15, fixed: true },
          { name: "relax", length: 0.4, fixed: true },
        ],
        names: { strokeStart: "ready" },
      });
    assert.ok(timed.success);
    return {
      context,
      phases: timed.value,
      place: {
        prop: "glasses",
        side: "right",
        target: { type: "wear", on: { type: "site", site: "noseBridge" } },
        via: "wear",
        approach: { x: 0, y: 1, z: 0 },
        freedom: { type: "fixed" },
        retreat: 0,
        start: "start",
        time: "stroke",
        end: "end",
      },
      arm: {
        side: "left",
        shape: "point",
        stages: [{
          type: "goal",
          goal: {
            effector: { type: "hand", side: "left", surface: "indexTip" },
            target: { type: "site", site: "earLeft" },
            align: "contact",
          },
          start: "strokeStart",
          end: "relax",
        }],
        start: "start",
        back: "end",
      },
    };
  }

  function compare(
    { context, phases, place, arm }: IOccurrence,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const compiled: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      prepareDressSteady(context, {
        clocks: [phases],
        operands: [{ type: "custodyPlace", props: place }, { type: "reachArm", props: arm }],
      });
    const direct: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        family: "dress",
        interrupts: DRESS_INTERRUPTS,
        overlay: true,
        decisive: "stroke",
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [
          AutoMovieMotionHumanCustody.place(context, { phases, ...place }),
          AutoMovieMotionHumanReach.arm(context, { phases, ...arm }),
        ],
      });
    assert.equal(compiled.success, direct.success);
    assert.deepEqual(compiled.success ? [] : compiled.errors, direct.success ? [] : direct.errors);
    assert.deepEqual(compiled.warnings ?? [], direct.warnings ?? []);
    if (compiled.value === null || direct.value === null) {
      assert.equal(compiled.value, direct.value);
      return compiled;
    }
    assert.equal(compiled.value.family, direct.value.family);
    assert.equal(compiled.value.decisive, direct.value.decisive);
    assert.equal(compiled.value.end, direct.value.end);
    assert.deepEqual(compiled.value.events, direct.value.events);
    assert.deepEqual(compiled.value.interrupts, direct.value.interrupts);
    assert.deepEqual(
      compiled.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
      direct.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
    );
    return compiled;
  }

  test("composes the entered base, placement and steadying arm as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    compare(occurrence(body, { right: "glasses" }));
  });

  test("refuses a placement from a hand without the item as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result: ReturnType<typeof compare> = compare(occurrence(body, {}));
    assert.ok(!result.success);
  });
});

/** One occurrence's context, phases, placement and steadying arm. */
interface IOccurrence {
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<string>;
  place: IAutoMovieMotionHumanPartCustodyPlace<string>["props"];
  arm: IAutoMovieMotionHumanPartReachArm<string>["props"];
}
