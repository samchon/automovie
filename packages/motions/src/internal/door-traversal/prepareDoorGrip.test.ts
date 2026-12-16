import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { AutoMovieMotionHumanObject } from "../../index";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import type { HumanTravelLeafOpenDoorInstant as Instant } from "./HumanTravelLeafOpenDoorInstant";
import { prepareDoorGrip } from "./prepareDoorGrip";

/**
 * The compiled door grip binds its support inside the declaration.
 *
 * Scenarios:
 *
 * 1. From the entered stance, the grip judges its lean against that stance
 *    in the receiver's own context, as the direct authoring call does.
 * 2. A walk refused with a playable prefix publishes that prefix alone on its
 *    realized span, without planned events, cuts or yields, and never reads
 *    the grip.
 */
describe("prepareDoorGrip", (): void => {
  const DOOR = requireArchetypeFixture(AutoMovieArchetypeDoor.create(
    { kind: "hinged", hinge: "right", hardware: "plate" },
    3331921857904601,
  ));
  const HINGE = DOOR.affordance("hinge");
  const HANDLE = DOOR.affordance("pull");
  const PIVOT: IAutoMovieVector3 = { ...HINGE.frame.translation, y: 0 };
  const ROTATION: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180);
  const POSITION: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreQuaternion.rotateVector(ROTATION, PIVOT),
    -1,
  );
  const PULL: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    POSITION,
    AutoMovieCoreQuaternion.rotateVector(ROTATION, HANDLE.frame.translation),
  );
  const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts = {
    walk: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.3 }],
  };
  const GRIP: IAutoMovieMotionHumanPartGripOn<Instant>["props"] = {
    target: { type: "site", entity: "door", site: "pull" },
    side: "right",
    start: "start",
    time: "held",
    take: false,
    recourse: ["lean"],
    digits: { open: "closure" },
  };

  async function occurrence(): Promise<IOccurrence> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      at: { x: PULL.x + 0.31, y: 0, z: -0.38 },
      props: [AutoMovieMotionHumanObject.prop(
        "door",
        { affordances: [HANDLE], shapes: () => DOOR.shapes() },
        { type: "rigid", position: POSITION, rotation: ROTATION },
      )],
      seed: "door-grip",
    });
    const timed: IAutoMovieResult<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanPhases.sequenceResult<Instant>(context, {
        phases: [
          { name: "reach", length: 0.6, fixed: true, event: false },
          { name: "held", length: 1.4, fixed: true },
        ],
      });
    assert.ok(timed.success);
    return { context, phases: timed.value };
  }

  test("grips from the entered stance in the receiver's context as the direct authoring call", async (): Promise<void> => {
    const { context, phases }: IOccurrence = await occurrence();
    const compiled: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      prepareDoorGrip.entered(context, {
        clocks: [phases],
        interrupts: INTERRUPTS,
        yields: ["head"],
        operands: [{ type: "gripOn", beneath: "only", props: GRIP }],
      });
    const entered: ReturnType<typeof AutoMovieMotionHumanBase.entered> =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const direct: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        interrupts: INTERRUPTS,
        yields: ["head"],
        phases,
        base: entered,
        parts: [AutoMovieMotionHumanGrip.on(context, { phases, ...GRIP, beneath: entered })],
      });
    assert.equal(compiled.success, direct.success);
    assert.deepEqual(compiled.success ? [] : compiled.errors, direct.success ? [] : direct.errors);
    assert.deepEqual(compiled.warnings ?? [], direct.warnings ?? []);
    if (compiled.value === null || direct.value === null) {
      assert.equal(compiled.value, direct.value);
      return;
    }
    assert.equal(compiled.value.end, direct.value.end);
    assert.deepEqual(compiled.value.events, direct.value.events);
    assert.deepEqual(compiled.value.interrupts, direct.value.interrupts);
    assert.deepEqual(compiled.value.yields, direct.value.yields);
    assert.deepEqual(
      compiled.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
      direct.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
    );
  });

  test("publishes a refused walk's playable prefix alone on its realized span", async (): Promise<void> => {
    const { context, phases }: IOccurrence = await occurrence();
    // A prefix shorter than the declared 2 s clock.
    const prefix: IAutoMovieMotionHumanActionPlan = {
      end: 0.8,
      events: [],
      contacts: context.entry.supports.map(
        (support: IAutoMovieMotionHumanEntryState.ISupport): IAutoMovieMotionHumanContactWindow =>
          ({ ...support, start: 0, end: 1 }),
      ),
      posture: () => context.entry.posture,
    };
    const refusal: IAutoMovieMotionError = refuseHumanMotion({
      kind: "reach", axis: "handle", value: 90,
      reason: "the leaf swings faster than the walk follows", fix: "slow the leaf",
    }).errors[0]!;
    const result: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      prepareDoorGrip.plan(context, {
        clocks: [phases],
        interrupts: INTERRUPTS,
        yields: ["head"],
        operands: [
          {
            type: "gripOn",
            beneath: "only",
            get props(): IAutoMovieMotionHumanPartGripOn<Instant>["props"] {
              throw new Error("gripped after a refused walk");
            },
          },
          { type: "actionPlan", props: { source: { success: false, value: prefix, errors: [refusal] } } },
        ],
      });
    assert.ok(!result.success && result.value !== null);
    assert.equal(readMotionFinding(result).axis, "handle");
    assert.ok(nclose(result.value.end, 0.8), `${result.value.end}`);
    assert.equal(result.value.events.length, 0);
    assert.deepEqual(result.value.interrupts, {});
    assert.ok(!(result.value.yields ?? []).includes("head"));
  });
});

/** One occurrence's context and clock before the door. */
interface IOccurrence {
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<Instant>;
}
