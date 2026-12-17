import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { compileFittedSteps } from "./compileFittedSteps";
import { fitMotionDuration } from "./fitMotionDuration";

test("a refused fall keeps entry findings and times the retained descent once", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "entry", value: 0, reason: "Exit delayed.", fix: "Allow more time.",
  }, 0, undefined, "warning");
  const fall: ReturnType<typeof compileFittedSteps<"fall">> = compileFittedSteps("fall", { decisive: "touchdown" });
  const observed: number[] = [];
  const warnings: (IAutoMovieMotionError | undefined)[] = [];
  for (const height of [1, 2500]) {
    const canopy: IAutoMovieMotionHumanFlight.ICanopy = { height, drag: 35, inflation: 1.2 };
    let clocks: number = 0;
    const context: IAutoMovieMotionHumanActionContext = {
      ...motionActionContext(body, {}, {
        at: { x: 0, y: 2400, z: 0 }, base: { kind: "airborne" }, supports: [],
      }),
      get tempo(): number { ++clocks; return 1; },
    };
    const result: ReturnType<typeof fall> = fall(context, {
      props: { drag: 0.5, canopy }, canopy, entry: { warnings: [entry] },
    }, {});
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.axis, "canopy.height");
    assert.equal(result.value === null, height > 2400);
    observed.push(clocks);
    warnings.push(result.warnings?.[0]);
  }
  assert.deepEqual(observed, [1, 0]);
  assert.equal(warnings[0], entry);
  assert.equal(warnings[1], entry);
});

test("failed fitted steps never activate the clock's publication policy", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const dormant: { readonly interrupts: never; readonly yields: never } = {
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

test("shared fitted publication isolates names, resolves defaults once and preserves the part's own event", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  let reads: number = 0;
  const first: ReturnType<typeof compileFittedSteps<"support">> = compileFittedSteps("support", {
    get family(): string { ++reads; return "balance"; },
    decisive: "settled",
  });
  const second: typeof first = compileFittedSteps("support", { family: "rest", decisive: "still" });
  const refused: ReturnType<typeof first> = first(context, { stances: [] }, {});
  assert.ok(!refused.success && refused.value === null);
  assert.equal(reads, 0);
  for (const event of ["settled", "still", "settled"]) {
    const apply: typeof first = event === "still" ? second : first;
    const value: IAutoMovieMotionHumanPrepared = requireMotionValue(apply(context, {
      stances: [{
        duration: 0.75, event,
        contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }],
      }],
    }, {}));
    assert.equal(value.family, event === "still" ? "rest" : "balance");
    assert.equal(value.decisive, event);
    assert.equal(value.events.filter(({ name }: (typeof value.events)[number]): boolean => name === event).length, 1);
    assert.ok(!value.events.some(({ name }: (typeof value.events)[number]): boolean => name === "support"));
  }
  assert.equal(reads, 1);
});

test("a missing end and an invalid retained interval keep the fit's findings without placing a part", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const warning: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "entry", value: 0, reason: "Late entry.", fix: "Allow time.",
  }, 0, undefined, "warning");
  const refusal: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "route", value: 0, reason: "Short route.", fix: "Extend the route.",
  });
  const part: ReturnType<typeof prepareHumanPart> = prepareHumanPart({});
  for (const success of [true, false]) {
    const result: ReturnType<typeof fitMotionDuration> = fitMotionDuration(
      prepareHumanBaseOnly, context, "interval",
      success
        ? { success: true, value: part, warnings: [warning] }
        : { success: false, value: part, errors: [refusal], warnings: [warning] },
      (): number | undefined => success ? undefined : -1,
      (): never => { throw new Error("An absent interval has no placement."); },
    );
    assert.ok(!result.success && result.value === null);
    assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis),
      success ? ["end"] : ["route", "phases[0].length"]);
    assert.equal(result.warnings?.length, 1);
    assert.equal(result.warnings?.[0], warning);
  }
});

test("a refused seat does not read the dependent movement or hide the seating diagnostic", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const ride: ReturnType<typeof compileFittedSteps<"drivenRide">> = compileFittedSteps("drivenRide", {});
  const result: ReturnType<typeof ride> = ride(context, {
    context, props: { on: "absent", duration: 1 },
    get driven(): never { throw new Error("No seat for the driven part."); },
    get phases(): never { throw new Error("No seat for the clock."); },
    get decisive(): never { throw new Error("No seat for the decisive cue."); },
  }, {});
  assert.ok(!result.success && result.value === null);
  assert.ok(result.errors.length > 0);
});
