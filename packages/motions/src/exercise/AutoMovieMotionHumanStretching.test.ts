import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStretching,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanStretching.stretch", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  function fixture(): Promise<IAutoMovieMotionHumanBody> {
    return (body ??= humanFixtureBody("m-average"));
  }

  async function plan(
    params: IAutoMovieMotionHumanStretch.IParams,
  ): Promise<IAutoMovieMotionHumanPrepared> {
    return AutoMovieMotionHumanStretching.stretch(
      motionActionContext<IAutoMovieMotionHumanStretch.IParams>(await fixture(), params),
    );
  }

  test("enters, holds the asked seconds and releases", async () => {
    for (const kind of ["neckSide", "overheadSide"] as const) {
      const planned = await plan({ kind, hold: 3 });
      const at = (name: string): number =>
        planned.events.find((event) => event.name === name)!.time;
      assert.ok(at("enter") < at("reachEnd"), kind);
      assert.ok(nclose(at("release") - at("reachEnd"), 3, 1e-6), kind);
    }
  });

  test("bends the side within the lean's own joints on a body that leaves a spinal joint free", async () => {
    // The fixture body leaves `upperChest` free. Summing a free joint's range
    // once asked the lean for an infinite angle, which it refused.
    const prepared = AutoMovieMotionHumanStretching.stretch(
      motionActionContext<IAutoMovieMotionHumanStretch.IParams>(await fixture(), {
        kind: "overheadSide",
        depth: "mild",
        hold: 0,
      }),
    );
    assert.ok(Number.isFinite(prepared.end) && prepared.end > 0);
  });

  /**
   * Pin the calf stretch's plan through the public template.
   *
   * Scenarios:
   *
   * 1. The phrase shifts the weight, steps the rear foot back, leans, holds
   *    the asked seconds, leans back, steps forward, shifts back and settles,
   *    each cue after the last.
   * 2. The front foot bears throughout; the rear foot bears on its entry
   *    place until `lift`, on its footprint from `landed` to `gathered` and on
   *    its entry place again from `returned`.
   * 3. The plan reports the depth's share it read: `stretch.mild` for a mild
   *    stretch and `stretch.moderate` for a moderate one.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the calf phrase's cues, its feet's windows and the depth's share it reports.
   * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieMotionHumanStretching.stretch from a standing entry and reads only the published cues, contact windows and reported defaults.
   * @evidence contracts/development/testing.md#independent-expectations The window bounds follow from the documented cues and the reported key from the documented depth keys.
   */
  test("steps the calf's foot back, leans by the depth and stands again", async () => {
    for (const depth of ["mild", "moderate"] as const)
      splitStance(await plan({ kind: "calf", side: "right", hold: 2, depth }), {
        label: `calf ${depth}`,
        front: "leftFoot",
        rear: "rightFoot",
        hold: 2,
        keys: [depth === "mild" ? "stretch.mild" : "stretch.moderate"],
      });
  });

  /**
   * Pin the yoga poses' plans through the public template.
   *
   * Scenarios:
   *
   * 1. Each pose on the right leg shifts the weight, steps the left foot back,
   *    takes the pose, holds the asked seconds, returns, steps forward, shifts
   *    back and settles, each cue after the last.
   * 2. The right foot bears throughout; the left foot bears on its entry
   *    place until `lift`, on its footprint from `landed` to `gathered` and on
   *    its entry place again from `returned`.
   * 3. Warrior I reports the overhead arms' keys and the other two do not.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the yoga phrase's cues, its feet's windows and the overhead keys only warrior I reads.
   * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieMotionHumanStretching.stretch from a standing entry and reads only the published cues, contact windows and reported defaults.
   * @evidence contracts/development/testing.md#independent-expectations The window bounds follow from the documented cues, the feet from the documented front leg, and the keys from the documented arms.
   */
  test("steps into each yoga pose on the side's leg and stands again", async () => {
    for (const kind of ["warriorOne", "warriorTwo", "triangle"] as const) {
      const planned = await plan({ kind, side: "right", hold: 2 });
      splitStance(planned, {
        label: kind,
        front: "rightFoot",
        rear: "leftFoot",
        hold: 2,
        keys: ["stretch.moderate"],
      });
      const overhead: boolean = planned.defaults.some(
        (use) => use.key === "stretch.overheadShoulder",
      );
      assert.equal(overhead, kind === "warriorOne", `${kind}: overhead arms`);
    }
  });

  test("refuses the poses that wait on their own-body contact laws", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    for (const kind of ["crossBody", "quadriceps", "tree"] as const)
      assert.throws(
        () =>
          AutoMovieMotionHumanStretching.stretch(
            motionActionContext<IAutoMovieMotionHumanStretch.IParams>(
              performer,
              { kind },
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "kind",
      );
  });
});

/**
 * Assert a split stance's phrase: its cues in order, the hold's seconds, the
 * front foot bearing throughout, the rear foot on its entry place until
 * `lift`, on its footprint from `landed` to `gathered` and on its entry place
 * again from `returned`, and the defaults keys the plan reports.
 */
function splitStance(
  planned: IAutoMovieMotionHumanPrepared,
  props: {
    label: string;
    front: "leftFoot" | "rightFoot";
    rear: "leftFoot" | "rightFoot";
    hold: number;
    keys: readonly IAutoMovieMotionHumanDefault.Key[];
  },
): void {
  const { label } = props;
  const at = (name: string): number =>
    planned.events.find((event) => event.name === name)!.time;
  const cues: readonly string[] = [
    "enter",
    "lift",
    "landed",
    "reachEnd",
    "release",
    "gathered",
    "returned",
    "settled",
  ];
  for (const [i, cue] of cues.slice(1).entries())
    assert.ok(at(cues[i]!) < at(cue), `${label}: ${cues[i]} before ${cue}`);
  assert.ok(at("settled") < planned.end, `${label}: settled before the end`);
  assert.ok(nclose(at("release") - at("reachEnd"), props.hold, 1e-6), `${label}: hold`);
  const share = (name: string): number => at(name) / planned.end;
  const front = planned.contacts.filter((c) => c.part === props.front);
  assert.equal(front.length, 1, `${label}: one front contact`);
  assert.ok(nclose(front[0]!.start, 0) && nclose(front[0]!.end, 1), `${label}: front bears throughout`);
  const rear = planned.contacts
    .filter((c) => c.part === props.rear)
    .sort((a, b) => a.start - b.start);
  assert.equal(rear.length, 3, `${label}: three rear contacts`);
  assert.ok(
    nclose(rear[0]!.start, 0) && nclose(rear[0]!.end, share("lift"), 1e-9),
    `${label}: rear entry place until lift`,
  );
  assert.ok(
    nclose(rear[1]!.start, share("landed"), 1e-9) && nclose(rear[1]!.end, share("gathered"), 1e-9),
    `${label}: rear footprint from landed to gathered`,
  );
  assert.ok(
    nclose(rear[2]!.start, share("returned"), 1e-9) && nclose(rear[2]!.end, 1),
    `${label}: rear entry place from returned`,
  );
  for (const key of props.keys)
    assert.ok(
      planned.defaults.some((use) => use.key === key),
      `${label}: reports ${key}`,
    );
}
