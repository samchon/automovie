import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareDressGrip } from "./prepareDressGrip";

/**
 * The compiled helmet branch of `dress` composes as the direct authoring call.
 *
 * Scenarios:
 *
 * 1. A held prop gripped at its opposite wall yields the same outcome, events,
 *    contacts and findings either way.
 * 2. A hand that does not hold the helmet refuses the placement, and the
 *    refusal publishes the same findings and playable prefix either way.
 * 3. When the grip refuses too, the placement's refusal precedes the grip's,
 *    as the direct call orders them.
 * 4. Each occurrence reads its own operand, prepared parts and interrupts.
 */
describe("prepareDressGrip", (): void => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts = {
    stand: [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, blend: 0.3 }],
  };

  function helmet(): IAutoMovieMotionHumanProp {
    function wall(id: string, x: number): IAutoMovieAffordance {
      return {
      id,
      kind: "handle",
      frame: {
        translation: { x, y: 0, z: 0 },
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      };
    }
    return {
      subject: "helmet",
      frame: { position: { x: 0, y: 1.2, z: 0.35 }, rotation: IDENTITY },
      points: {},
      affordances: [wall("hold", 0.12), wall("brace", -0.12)],
      shapes: [],
    };
  }

  function occurrence(
    body: IAutoMovieMotionHumanBody,
    holds: IAutoMovieMotionHumanEntryState["holds"] = { right: "helmet" },
  ): IOccurrence {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      props: [helmet()],
      holds,
      seed: "dress-grip",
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
        prop: "helmet",
        side: "right",
        target: { type: "wear", on: { type: "site", site: "crown" } },
        via: "wear",
        start: "start",
        time: "stroke",
        end: "end",
      },
      grip: {
        target: { type: "site", entity: "helmet", site: "brace" },
        side: "left",
        time: "strokeStart",
        release: "stroke",
        back: "end",
        take: false,
      },
    };
  }

  test("composes the entered base, placement and gripped wall as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    compare(occurrence(body));
  });

  test("refuses a placement from a hand without the helmet as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result: ReturnType<typeof compare> = compare(occurrence(body, {}));
    assert.ok(!result.success);
  });

  test("keeps the placement's refusal ahead of the grip's as the direct authoring call", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refused: IOccurrence = occurrence(body, {});
    const both: IOccurrence = {
      ...refused,
      grip: { ...refused.grip, target: { type: "site", entity: "helmet", site: "visor" } },
    };
    const result: ReturnType<typeof compare> = compare(both);
    // Each part's own refusal, in the declared order: the placement, then the grip.
    const placed: ReturnType<typeof AutoMovieMotionHumanCustody.place> =
      AutoMovieMotionHumanCustody.place(both.context, { phases: both.phases, ...both.place });
    const gripped: ReturnType<typeof AutoMovieMotionHumanGrip.on> =
      AutoMovieMotionHumanGrip.on(both.context, { phases: both.phases, ...both.grip });
    assert.ok(!placed.success && !gripped.success);
    assert.ok(!result.success);
    assert.deepEqual(result.errors, [...placed.errors, ...gripped.errors]);
  });

  function compare({
    context,
    phases,
    place,
    grip,
  }: IOccurrence): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const compiled: IAutoMovieResult<
      IAutoMovieMotionHumanPrepared,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPrepared | null
    > = prepareDressGrip(context, {
      clocks: [phases],
      interrupts: INTERRUPTS,
      operands: [{ type: "custodyPlace", props: place }, { type: "gripOn", props: grip }],
    });
    const direct: IAutoMovieResult<
      IAutoMovieMotionHumanPrepared,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPrepared | null
    > = AutoMovieMotionHumanAuthoring.prepareResult(context, {
      family: "dress",
      interrupts: INTERRUPTS,
      overlay: true,
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.place(context, { phases, ...place }),
        AutoMovieMotionHumanGrip.on(context, { phases, ...grip }),
      ],
      decisive: "stroke",
    });
    assert.equal(compiled.success, direct.success);
    assert.deepEqual(
      compiled.success ? [] : compiled.errors,
      direct.success ? [] : direct.errors,
    );
    assert.deepEqual(compiled.warnings ?? [], direct.warnings ?? []);
    if (compiled.value === null || direct.value === null) {
      assert.equal(compiled.value, direct.value);
      return compiled;
    }
    assert.equal(compiled.value.family, "dress");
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

  test("reads each occurrence's own operand", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const reads: string[] = [];
    const sites: string[] = ["brace", "hold"];
    for (const site of sites) {
      const {
        context,
        phases,
        place,
        grip,
      }: IOccurrence = occurrence(body);
      prepareDressGrip(context, {
        clocks: [phases],
        interrupts: INTERRUPTS,
        operands: [{ type: "custodyPlace", props: place }, {
          type: "gripOn",
          get props(): IAutoMovieMotionHumanPartGripOn["props"] {
            reads.push(site);
            return { ...grip, target: { type: "site", entity: "helmet", site } };
          },
        }],
      });
    }
    assert.deepEqual(reads, ["brace", "hold"]);
  });
});

/** One occurrence's context, phases and grip operand. */
interface IOccurrence {
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<string>;
  place: IAutoMovieMotionHumanPartCustodyPlace<string>["props"];
  grip: IAutoMovieMotionHumanPartGripOn["props"];
}
