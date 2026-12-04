import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareWeightAt as humanPhysicsPrepareWeightAt } from "./human-physics/prepareWeightAt";
import type { ITiming as IHumanPhysicsTiming } from "./human-physics/ITiming";
import type { IBalanced as IHumanPhysicsBalanced } from "./human-physics/IBalanced";
import { prepare as humanPhysicsPrepare } from "./human-physics/prepare";
import type { IClock as IHumanPhysicsClock } from "./human-physics/IClock";
import { fromClock as humanPhysicsFromClock } from "./human-physics/fromClock";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

/** At most six binary64 operations convert the clock and normalize each ramp. */
const ROUNDING: number = 32 * Number.EPSILON * 8;

export function test_motions_law_human_physics_clock(): void {
  const timing: IHumanPhysicsTiming = {
    end: 8,
    events: [
      { name: "pulse", time: 1 },
      { name: "other", time: 1.5 },
      { name: "pulse", time: 2 },
    ],
  };
  const params: IHumanPhysicsBalanced = {
    balance: {
      by: "hips",
      from: { event: "pulse", index: 1, offset: -0.5 },
      to: { of: "score", event: "beat", index: 2, offset: 0.25 },
      ramp: { in: 1.5e308, out: 7.5e307 },
    },
  };
  function resolve(instant: AutoMovieMotionHumanScheduledInstant): number {
    assert.deepEqual(
      instant,
      {
    of: "score",
    event: "beat",
    index: 2,
    offset: 0.25,
},
      "resolve the original ordered cue address",
    );
    return 74.5;
  }
  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsPrepare(
    params,
    {},
    70,
    timing,
    resolve,
  );
  assert.ok(
    window !== null &&
    nclose(window.start, 1.5, ROUNDING) &&
    nclose(window.end, 4.5, ROUNDING) &&
    nclose(window.ramp.in, 2, ROUNDING) &&
    nclose(window.ramp.out, 1, ROUNDING) &&
    nclose(humanPhysicsPrepareWeightAt(window)(3.5), 1, ROUNDING),
    "the endpoints and the compressed ratio stay on the action clock",
  );
  function withBounds(
    from: NonNullable<NonNullable<IHumanPhysicsBalanced["balance"]>["from"]>,
    to: NonNullable<NonNullable<IHumanPhysicsBalanced["balance"]>["to"]>,
  ): IHumanPhysicsBalanced {
    return { balance: { by: "hips", from, to } };
  }
  assert.ok(
    throwsError((): unknown => humanPhysicsPrepare(params, {}, 70, timing), "resolve that anchor") &&
    throwsError((): unknown => humanPhysicsPrepare(withBounds({ event: "pulse", index: 2 }, { event: "end" }), {}, 70, timing), "occurrence") &&
    throwsError((): unknown => humanPhysicsPrepare(withBounds({ event: "end" }, { event: "start" }), {}, 70, timing), "end at or after") &&
    humanPhysicsPrepare(withBounds({ event: "end", offset: 1 }, { event: "end", offset: 2 }), {}, 70, timing) === null,
    "unresolvable and backwards bounds are separate refusals",
  );

  const calls: string[] = [];
  const clock: IHumanPhysicsClock = {
    end: timing.end,
    events: (): IAutoMovieMotionEvent[] => {
      calls.push("events");
      return [...timing.events];
    },
  };
  const local = withBounds({ event: "pulse" }, { event: "pulse", index: 1 });
  const direct = withBounds({ event: "start" }, { event: "end" });
  const badOpening = withBounds(
    { event: "pulse", index: -1 },
    { event: "pulse" },
  );
  const external = withBounds(
    { of: "score", event: "beat" },
    { event: "pulse" },
  );
  assert.ok(
    humanPhysicsFromClock({}, {}, 70, clock) === null &&
    humanPhysicsFromClock({ balance: { ...local.balance, weight: 0 } }, {}, 70, clock) === null &&
    humanPhysicsFromClock(direct, {}, 70, clock)?.end === 8 &&
    throwsError(() => humanPhysicsFromClock(badOpening, {}, 70, clock), "nonnegative integer") &&
    throwsError(() => humanPhysicsFromClock(external, {}, 70, clock), "resolve that anchor") &&
    calls.length === 0,
    "an inactive, direct or earlier-refused request never reads events",
  );
  const localWindow: IAutoMovieMotionHumanBalance.Window =
    humanPhysicsFromClock(local, {}, 70, clock);
  assert.ok(
    localWindow?.start === 1 && localWindow.end === 2,
    "both local endpoints read one event list",
  );
  assert.deepEqual(
    calls,
    [
    "events",
],
    "one read services both local endpoints",
  );
  const externalWindow: IAutoMovieMotionHumanBalance.Window =
    humanPhysicsFromClock(external, {}, 70, clock, (): number => {
      calls.push("external");
      return 70.5;
    });
  assert.ok(
    externalWindow?.start === 0.5 && externalWindow.end === 1,
    "resolve the opening before reading closing events",
  );
  assert.deepEqual(
    calls,
    ["events", "external", "events"],
    "each request materializes its own events in bound order",
  );
}
