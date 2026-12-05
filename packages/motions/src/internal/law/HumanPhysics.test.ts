import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBalance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../../test/src/features/internal/throwsError";
import { shift as humanPhysicsShift } from "./human-physics-2/shift";
import { fixed as humanPhysicsFixed } from "./human-physics/fixed";
import { prepareWeightAt } from "./human-physics/prepareWeightAt";
import { prepareDuring as humanPhysicsPrepareDuring } from "./human-physics/prepareDuring";
import { prepareSupportOffset } from "./human-physics/prepareSupportOffset";
import type { ITiming as IHumanPhysicsTiming } from "./human-physics/ITiming";
import type { IBalanced as IHumanPhysicsBalanced } from "./human-physics/IBalanced";
import { prepare as humanPhysicsPrepare } from "./human-physics/prepare";
import type { IClock as IHumanPhysicsClock } from "./human-physics/IClock";
import { fromClock as humanPhysicsFromClock } from "./human-physics/fromClock";

describe("HumanPhysics", () => {
  test(
    "admits supported corrections, eases them over the law window and refuses invalid requests",
    () => {
      const ROUNDING: number = 1e-12;

      const law: Parameters<typeof humanPhysicsShift>[1] = {
        balance: { from: { event: "start" }, to: { event: "end" }, weight: 0.5 },
      };
      const shifted: ReturnType<typeof humanPhysicsShift> = humanPhysicsShift(
        { balance: { by: "hips" } },
        law,
      );
      assert.ok(
        humanPhysicsShift({}, law) === null &&
        shifted !== null &&
        shifted.by === "hips" &&
        shifted.weight === 0.5 &&
        shifted.from.event === "start" &&
        shifted.ramp.in === 0,
        "no request, no shift; the law's bounds and weight",
      );

      assert.ok(
        throwsError((): unknown =>
          humanPhysicsShift({ balance: { by: "hips" } }),
        ) &&
        throwsError((): unknown =>
          humanPhysicsShift({ balance: { by: "hips", weight: 1.5 } }, law),
        ) &&
        throwsError((): unknown =>
          humanPhysicsFixed(
            { balance: { by: "trunk" } },
            "the pose is fixed",
            law,
          ),
        ) &&
        !throwsError((): unknown =>
          humanPhysicsFixed(
            { balance: { by: "trunk", weight: 0 } },
            "the pose is fixed",
            law,
          ),
        ),
        "an incomplete or out-of-range request, and a part the law cannot move",
      );

      const window: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
        by: "hips",
        weight: 0.8,
        start: 1,
        end: 3,
        ramp: { in: 0.5, out: 0.5 },
      };
      // A minimum-jerk ramp is at half weight at its midpoint.
      const edge: number = 0.4;
      const weightAt = prepareWeightAt(window);
      const supported = prepareWeightAt(
        humanPhysicsPrepareDuring(window)(1.5, 2.5),
      );
      assert.ok(
        nclose(weightAt(1.25), edge, ROUNDING) &&
        nclose(weightAt(2.75), edge, ROUNDING) &&
        weightAt(2) === 0.8 &&
        weightAt(0.5) === 0 &&
        weightAt(3.5) === 0 &&
        supported(1.25) === 0 &&
        supported(2) === 0.8,
        "eased over the ramps, none outside or off the phase",
      );

      function square(
        x: number,
        z: number,
      ): IAutoMovieMotionHumanBalance.ISupport {
        return {
          centre: { x, y: 0.9, z },
          points: [
            { x: -0.1, y: 0, z: -0.1 },
            { x: 0.1, y: 0, z: -0.1 },
            { x: 0.1, y: 0, z: 0.1 },
            { x: -0.1, y: 0, z: 0.1 },
          ],
        };
      }
      const left: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
      const supportOffset = prepareSupportOffset();
      assert.ok(
        nclose(supportOffset(square(0.3, 0), left)!, 0.2, ROUNDING) &&
        supportOffset(square(0, 0), left) === 0 &&
        supportOffset(square(0.3, 0.5), left) === null,
        "the least move onto the hull",
      );
    },
  );

  test(
    "resolves window cues lazily in bound order without reading unused events",
    () => {
      const ROUNDING: number = 32 * Number.EPSILON * 8;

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
        nclose(prepareWeightAt(window)(3.5), 1, ROUNDING),
        "the endpoints and the compressed ratio stay on the action clock",
      );
      function withBounds(
        from: NonNullable<NonNullable<IHumanPhysicsBalanced["balance"]>["from"]>,
        to: NonNullable<NonNullable<IHumanPhysicsBalanced["balance"]>["to"]>,
      ): IHumanPhysicsBalanced {
        return { balance: { by: "hips", from, to } };
      }
      assert.ok(
        throwsError(
          (): unknown => humanPhysicsPrepare(params, {}, 70, timing),
          "resolve that anchor",
        ) &&
        throwsError(
          (): unknown =>
            humanPhysicsPrepare(
              withBounds({ event: "pulse", index: 2 }, { event: "end" }),
              {},
              70,
              timing,
            ),
          "occurrence",
        ) &&
        throwsError(
          (): unknown =>
            humanPhysicsPrepare(
              withBounds({ event: "end" }, { event: "start" }),
              {},
              70,
              timing,
            ),
          "end at or after",
        ) &&
        humanPhysicsPrepare(
          withBounds({ event: "end", offset: 1 }, { event: "end", offset: 2 }),
          {},
          70,
          timing,
        ) === null,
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
        humanPhysicsFromClock(
          { balance: { ...local.balance, weight: 0 } },
          {},
          70,
          clock,
        ) === null &&
        humanPhysicsFromClock(direct, {}, 70, clock)?.end === 8 &&
        throwsError(
          () => humanPhysicsFromClock(badOpening, {}, 70, clock),
          "nonnegative integer",
        ) &&
        throwsError(
          () => humanPhysicsFromClock(external, {}, 70, clock),
          "resolve that anchor",
        ) &&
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
    },
  );
});
