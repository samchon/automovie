import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { compileFittedSteps } from "./compileFittedSteps";

test("failed fitted steps never activate the clock's publication policy", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const dormant: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields"> = {
    get interrupts(): never { throw new Error("No cuts for an unplaced action"); },
    get yields(): never { throw new Error("No channels for an unplaced action"); },
  };
  const dock: ReturnType<typeof compileFittedSteps<"dock">> = compileFittedSteps("dock", {
    family: "supportTransfer", decisive: "trailContact",
  });
  const transfer: ReturnType<typeof dock> = dock(context, {
    duration: 1, lead: "right",
    get from(): never { throw new Error("Duration precedes carrier access"); },
    get to(): never { throw new Error("Duration precedes deck access"); },
    get cues(): never { throw new Error("Duration precedes contact timing"); },
  }, dormant);
  assert.ok(!transfer.success && transfer.value === null);
  assert.equal(transfer.errors[0]!.axis, "seconds");
  const approach: ReturnType<typeof compileFittedSteps<"approach">> =
    compileFittedSteps("approach", { decisive: "arrive" });
  const tracked: ReturnType<typeof approach> = approach(context, {
    target: { kind: "point", at: { x: 0, y: 0, z: 2 }, frame: "world" }, track: true,
  }, dormant);
  assert.ok(!tracked.success && tracked.value === null);
  assert.equal(tracked.errors[0]!.axis, "track");
  const crawl: ReturnType<typeof compileFittedSteps<"crawl">> = compileFittedSteps("crawl", {});
  const still: ReturnType<typeof crawl> = crawl(context, { kind: "knees", count: 0 }, dormant);
  assert.ok(!still.success && still.value === null);
  assert.equal(still.errors[0]!.axis, "count");
  const support: ReturnType<typeof compileFittedSteps<"support">> =
    compileFittedSteps("support", { family: "support" });
  const absent: ReturnType<typeof support> = support(context, { stances: [] }, dormant);
  assert.ok(!absent.success && absent.value === null);
  assert.equal(absent.errors[0]!.axis, "stances");
  const held: IAutoMovieMotionHumanPrepared = requireMotionValue(support(context, {
    stances: [{
      duration: 0.75, event: "settled",
      contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }],
    }],
  }, {}));
  assert.deepEqual(held.yields, ["head", "leftArm", "leftHand", "rightArm", "rightHand"]);
  // The sole fixed stance and its arrival copy the same dyadic seconds.
  assert.equal(held.end, 0.75);
  assert.equal(held.events.find(({ name }: (typeof held.events)[number]): boolean => name === "settled")?.time, held.end);
});

test("a short route retains its own fitted clock when a later occurrence travels farther", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const walk: ReturnType<typeof compileFittedSteps<"walk">> = compileFittedSteps("walk", {});
  const cuts: IAutoMovieMotionHumanPreparedCuts = {};
  const first: IAutoMovieMotionHumanPrepared = requireMotionValue(
    walk(context, { to: { x: 0, y: 0, z: 1 } }, { interrupts: cuts }),
  );
  const end: number = first.end;
  const longer: IAutoMovieMotionHumanPrepared = requireMotionValue(
    walk(context, { to: { x: 0, y: 0, z: 3 } }, { interrupts: {} }),
  );
  assert.ok(end > 0 && longer.end > end);
  assert.equal(first.end, end);
  assert.equal(first.interrupts, cuts);
  assert.notEqual(longer.interrupts, cuts);
  const medium: ReturnType<typeof compileFittedSteps<"locomote">> =
    compileFittedSteps("locomote", { family: "mediumWalk", decisive: "arrived" });
  const placed: IAutoMovieMotionHumanPrepared = requireMotionValue(medium(context, {
    mode: "walk", path: [{ x: 0, y: 0, z: 1 }], turn: "step",
  }, {}));
  assert.equal(placed.decisive, "arrived");
  // The alias refers to the exact fitted end, with no second measurement.
  assert.equal(placed.events.find(({ name }: (typeof placed.events)[number]): boolean => name === "arrived")?.time, placed.end);
});
