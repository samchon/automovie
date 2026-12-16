import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareAnimalLeadGrip } from "./prepareAnimalLeadGrip";

/**
 * The compiled lead grip binds the entered stance inside the declaration.
 *
 * Scenarios:
 *
 * 1. The grip reaches from the entered stance layered beneath it and judges
 *    its lean against that stance, as the direct authoring call does.
 * 2. A lead site the animal does not offer refuses the grip, and the refusal
 *    publishes the same findings and playable prefix either way.
 */
describe("prepareAnimalLeadGrip", (): void => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const LEAD: IAutoMovieAffordance = {
    id: "lead",
    kind: "rein",
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
  type Instant = "approach" | "hold" | "letGo" | "start" | "end";

  test("grips from the layered entered stance as the direct authoring call", async (): Promise<void> => {
    await compare("lead");
  });

  test("refuses a lead the animal does not offer as the direct authoring call", async (): Promise<void> => {
    const result: Awaited<ReturnType<typeof compare>> = await compare("halter");
    assert.ok(!result.success);
  });

  async function compare(
    site: string,
  ): Promise<IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      props: [{
        subject: "horse",
        frame: { position: { x: 0.35, y: 1, z: 0.4 }, rotation: IDENTITY },
        points: {},
        affordances: [LEAD],
        shapes: [],
      }],
      seed: "animal-lead",
    });
    const timed: IAutoMovieResult<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanPhases.sequenceResult<"approach" | "hold" | "letGo">(context, {
        phases: [
          { name: "approach", length: 0.5, fixed: true, event: false },
          { name: "hold", length: 1, fixed: true, event: false },
          { name: "letGo", length: 0.5, fixed: true, event: false },
        ],
      });
    assert.ok(timed.success);
    const phases: IAutoMovieMotionHumanPhases<Instant> = timed.value;
    const grip: IAutoMovieMotionHumanPartGripOn<Instant>["props"] = {
      target: { type: "site", entity: "horse", site },
      side: "right",
      time: "hold",
      release: "letGo",
      back: "end",
      take: false,
      recourse: [],
    };
    const compiled: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      prepareAnimalLeadGrip(context, {
        clocks: [phases],
        operands: [{ type: "gripOn", beneath: true, props: grip }],
      });
    const entered: ReturnType<typeof AutoMovieMotionHumanBase.entered> =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const direct: IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> =
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        decisive: "grip",
        overlay: true,
        phases,
        base: entered,
        parts: [AutoMovieMotionHumanGrip.on(
          AutoMovieMotionHumanAuthoring.over(context, [entered]),
          { phases, ...grip, beneath: entered },
        )],
      });
    assert.equal(compiled.success, direct.success);
    assert.deepEqual(compiled.success ? [] : compiled.errors, direct.success ? [] : direct.errors);
    assert.deepEqual(compiled.warnings ?? [], direct.warnings ?? []);
    if (compiled.value === null || direct.value === null) {
      assert.equal(compiled.value, direct.value);
      return compiled;
    }
    assert.equal(compiled.value.decisive, direct.value.decisive);
    assert.equal(compiled.value.end, direct.value.end);
    assert.deepEqual(compiled.value.events, direct.value.events);
    assert.deepEqual(
      compiled.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
      direct.value.contacts.map(({ kind, part, region, start, end }: IAutoMovieMotionHumanPrepared["contacts"][number]): unknown[] => [kind, part, region, start, end]),
    );
    return compiled;
  }
});
