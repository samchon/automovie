import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { SEATED_HOLD_LAYERS } from "./SEATED_HOLD_LAYERS";
import type { SeatedHoldPhase } from "./SeatedHoldPhase";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareSeatedHold } from "./prepareSeatedHold";

test("every requested layer set settles once and binds its own keyed cuts", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const gaze: NonNullable<AutoMovieMotionHumanEveryday.ISeatedHold["gaze"]> = {
    type: "world",
    transform: {
      position: { x: 0.4, y: 1.55, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  for (let layers: number = 0; layers < 8; ++layers) {
    const params: AutoMovieMotionHumanEveryday.ISeatedHold = {
      rise: 0.4,
      hold: 0.8,
      fall: 0.5,
      ...((layers & 1) === 0 ? {} : { yaw: 12 }),
      ...((layers & 2) === 0 ? {} : { gaze }),
      ...((layers & 4) === 0 ? {} : { tilt: 6 }),
    };
    function prepare(): IAutoMovieMotionHumanPrepared {
      return requireMotionValue(prepareSeatedHold(motionActionContext(body, params, { base: { kind: "seated" } })));
    }
    const plan: IAutoMovieMotionHumanPrepared = prepare();
    const settled: IAutoMovieMotionEvent[] = plan.events.filter(
      (event: IAutoMovieMotionEvent): boolean => event.name === "settled",
    );
    assert.equal(settled.length, 1, `layers ${layers}`);
    assert.ok(nclose(settled[0]!.time, 0.4), `layers ${layers}`);
    assert.equal(plan.decisive, "settled");
    assert.ok(nclose(plan.end, 1.7));
    // The cut table keeps its keyed shape, fresh for each occurrence.
    assert.equal(Object.getPrototypeOf(plan.interrupts), null);
    assert.ok((plan.interrupts.any?.length ?? 0) > 0);
    assert.notEqual(prepare().interrupts, plan.interrupts);
  }
});

test("a gaze over a turned trunk differs from the same gaze over the seat alone", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const gaze: NonNullable<AutoMovieMotionHumanEveryday.ISeatedHold["gaze"]> = {
    type: "world",
    transform: {
      position: { x: 0.4, y: 1.55, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  function prepare(yaw?: number): IAutoMovieMotionHumanPrepared {
    return requireMotionValue(prepareSeatedHold(motionActionContext(
      body,
      { rise: 0.4, hold: 0.8, fall: 0.5, gaze, ...(yaw === undefined ? {} : { yaw }) },
      { base: { kind: "seated" } },
    )));
  }
  const alone: IAutoMovieMotionHumanPrepared = prepare();
  const turned: IAutoMovieMotionHumanPrepared = prepare(30);
  assert.ok(turned.tracks.length > alone.tracks.length);
});

test("the seat is entered before the turn, and a refused turn stops the gaze", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const gaze: NonNullable<AutoMovieMotionHumanEveryday.ISeatedHold["gaze"]> = {
    type: "world",
    transform: {
      position: { x: 0.4, y: 1.55, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  // 170 degrees exceeds the lumbar and thoracic twist room, so the turn refuses.
  for (const [yaw, success] of [[12, true], [170, false]] as const) {
    const reads: ("entered" | "turn" | "gaze")[] = [];
    const seated: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISeatedHold> = motionActionContext(
      body,
      { rise: 0.4, hold: 0.8, fall: 0.5, yaw, gaze },
      { base: { kind: "seated" } },
    );
    const holds: IAutoMovieMotionHumanEntryState["holds"] = seated.entry.holds;
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISeatedHold> = {
      ...seated,
      entry: {
        ...seated.entry,
        get holds(): IAutoMovieMotionHumanEntryState["holds"] {
          reads.push("entered");
          return holds;
        },
      },
    };
    const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<SeatedHoldPhase>> =
      AutoMovieMotionHumanPhases.sequenceResult<SeatedHoldPhase>(context, {
        phases: [
          { name: "turn", length: 0.4, fixed: true, event: false },
          { name: "settled", length: 0.8, fixed: true, event: false },
          { name: "relax", length: 0.5, fixed: true },
        ],
      });
    const phases: IAutoMovieMotionHumanPhases<SeatedHoldPhase | "start" | "end"> = requireMotionValue(clock);
    const result: ReturnType<(typeof SEATED_HOLD_LAYERS)[number]> = SEATED_HOLD_LAYERS[3]!(context, {
      clocks: [phases],
      operands: [
        {
          type: "trunkTurn",
          get props(): IAutoMovieMotionHumanPartTrunkTurn<SeatedHoldPhase | "start" | "end">["props"] {
            reads.push("turn");
            return { start: "start", end: "end", rise: 0.4, fall: 0.5, by: { type: "yaw", degrees: yaw } };
          },
        },
        {
          type: "lookAt",
          get props(): IAutoMovieMotionHumanPartLookAt<SeatedHoldPhase | "start" | "end">["props"] {
            reads.push("gaze");
            return { start: "start", end: "end", rise: 0.4, fall: 0.5, target: gaze, recruit: "head" };
          },
        },
      ],
    });
    assert.equal(result.success, success, `yaw ${yaw}`);
    const entered: number = reads.indexOf("entered");
    const turned: number = reads.indexOf("turn");
    assert.ok(entered !== -1 && entered < turned, `yaw ${yaw}: ${reads.join(",")}`);
    assert.equal(reads.filter((read: string): boolean => read === "turn").length, 1, `yaw ${yaw}`);
    assert.equal(reads.filter((read: string): boolean => read === "gaze").length, success ? 1 : 0, `yaw ${yaw}`);
  }
});
