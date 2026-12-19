import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingReforming,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { planReformingGroup } from "./planReformingGroup";

/** A line of one rank, its two files `lateral` metres apart, facing `heading`. */
function line(lateral: number, heading: number = 0, ranks: number = 1): IAutoMovieMotionHumanFormation {
  return {
    blocks: [{
      layout: { kind: "line", ranks, files: 2 / ranks, spacing: { lateral, depth: 1 } },
      count: 2,
    }],
    frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading },
  };
}

function cast(body: IAutoMovieMotionHumanBody): (subject: string) => IAutoMovieMotionHumanPerformer | undefined {
  // File 0 stands on the line's left, +X facing +Z.
  const places: Record<string, number> = { a: 0.5, b: -0.5 };
  return (subject: string) => places[subject] === undefined
    ? undefined
    : {
        subject,
        body,
        at: { x: places[subject]!, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      };
}

function reforming(
  to: IAutoMovieMotionHumanFormation,
  rule: IAutoMovieMotionSpacingReforming["rule"],
  gait: IAutoMovieMotionSpacingReforming["gait"] = "walk",
  pivot: IAutoMovieMotionSpacingReforming.IWheel["pivot"] = "left",
): IAutoMovieMotionSpacingReforming {
  return {
    type: "reforming",
    members: [{ subject: "a" }, { subject: "b" }],
    from: line(1),
    to,
    rule,
    gait,
    start: 1,
    interval: 0.5,
    wheel: { pivot, outward: 33, ordinary: 30 },
    room: 3,
    seed: "group",
  };
}

/** Each member's last sample: where and when it ends. */
function ends(planned: ReturnType<typeof planReformingGroup>) {
  if (!planned.success) assert.fail(planned.errors.map(({ reason }) => reason).join("; "));
  return Object.fromEntries(
    [...planned.value].map(([subject, { samples }]) => [subject, samples.at(-1)!]),
  );
}

/** The floor metres a member's way goes. */
function travelled(planned: ReturnType<typeof planReformingGroup>, subject: string): number {
  if (!planned.success) assert.fail(planned.errors.map(({ reason }) => reason).join("; "));
  const { samples } = planned.value.get(subject)!;
  let length: number = 0;
  for (let k: number = 1; k < samples.length; ++k)
    length += Math.hypot(samples[k]!.x - samples[k - 1]!.x, samples[k]!.z - samples[k - 1]!.z);
  return length;
}

test("an extend opens a two-file line to its new spacing, each member on its own side, from the word", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const planned = planReformingGroup(
    reforming(line(2), { assign: "order", path: "straight", order: "together" }),
    cast(body),
  );
  const { a, b } = ends(planned);
  assert.deepEqual(
    { a: [a!.x, a!.z], b: [b!.x, b!.z], word: planned.success && planned.value.get("a")!.samples[0]!.time },
    { a: [1, 0], b: [-1, 0], word: 1 },
  );
});

test("a run opens the line sooner than a walk, and a march at quick time takes 1.3716 m/s", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const straight: IAutoMovieMotionSpacingReforming["rule"] = { assign: "order", path: "straight", order: "together" };
  const moved = (gait: IAutoMovieMotionSpacingReforming["gait"]): number => {
    const planned = planReformingGroup(reforming(line(2), straight, gait), cast(body));
    if (!planned.success) assert.fail(planned.errors.map(({ reason }) => reason).join("; "));
    // The member's arrival, before it turns to face its slot.
    return planned.value.get("a")!.samples.find(({ x }) => Math.abs(x - 1) < 1e-9)!.time;
  };
  const marched: number = moved("march");
  assert.deepEqual(
    { sooner: moved("run") < moved("walk"), march: Math.abs(0.5 / (marched - 1) - (108 * 0.762) / 60) < 1e-9 },
    { sooner: true, march: true },
  );
});

test("a steered re-form ends each member on its new slot within the room the steering law gives it", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { a, b } = ends(planReformingGroup(
    reforming(line(2), { assign: "nearest", path: "steered", order: "farFirst" }),
    cast(body),
  ));
  assert.deepEqual(
    { a: Math.hypot(a!.x - 1, a!.z) <= 0.005, b: Math.hypot(b!.x + 1, b!.z) <= 0.005 },
    { a: true, b: true },
  );
});

test("a wheel turns rigidly about the pivot flank, whose member goes less far than the other", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wheel: IAutoMovieMotionSpacingReforming["rule"] = { assign: "order", path: "arc", order: "together" };
  const left = planReformingGroup(reforming(line(1, 90), wheel, "march", "left"), cast(body));
  const right = planReformingGroup(reforming(line(1, 90), wheel, "march", "right"), cast(body));
  assert.deepEqual(
    {
      left: travelled(left, "a") < travelled(left, "b"),
      right: travelled(right, "b") < travelled(right, "a"),
    },
    { left: true, right: true },
  );
});

test("by rank the front rank steps off at the word and the rear one interval later", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const people = (subject: string): IAutoMovieMotionHumanPerformer | undefined => {
    const member = cast(body)(subject);
    // A column of one file: a in front, b one metre behind.
    return member === undefined ? undefined : { ...member, at: { x: 0, y: 0, z: subject === "a" ? 0 : -1 } };
  };
  const spacing: IAutoMovieMotionSpacingReforming = {
    ...reforming(line(1), { assign: "order", path: "straight", order: "byRank" }),
    from: line(1, 0, 2),
  };
  const planned = planReformingGroup(spacing, people);
  if (!planned.success) assert.fail(planned.errors.map(({ reason }) => reason).join("; "));
  // The first sample after the word at which each member has left its place.
  const departs = (subject: string): number => {
    const samples = planned.value.get(subject)!.samples;
    const k: number = samples.findIndex(({ x, z }) => Math.hypot(x - samples[0]!.x, z - samples[0]!.z) > 1e-9);
    return samples[k - 1]!.time;
  };
  assert.deepEqual({ a: departs("a"), b: departs("b") }, { a: 1, b: 1.5 });
});

test("two members whose straight ways cross at once are refused with the two of them", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Each takes the other's place: the files swap, so the ways meet midway.
  const swapped: IAutoMovieMotionHumanFormation = line(1, 180);
  const planned = planReformingGroup(
    reforming(swapped, { assign: "order", path: "straight", order: "together" }),
    cast(body),
  );
  assert.deepEqual(
    planned.success ? "planned" : planned.errors.map(({ axis, value }) => [axis, value]),
    [["group.spacing.rule.path", "b"]],
  );
});
