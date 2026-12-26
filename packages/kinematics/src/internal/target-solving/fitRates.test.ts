import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { layAdded } from "../frame-adding/layAdded";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { EASED_PRODUCT } from "./EASED_PRODUCT";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPosedTarget } from "./IPosedTarget";
import { fitRates } from "./fitRates";

const LIFE = { start: 0, end: 1 };
const HEIGHT: number = Math.sqrt(3);
const OPEN = { type: "open" } as const;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

/** A cart on a rail of three metres to each side, with the greatest acceleration of its drive. */
const rail = (id: string, acceleration: number): IAutoMovieRig => ({
  type: "rig", id,
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "rail", mass: null, solids: [] }, { id: "cart", mass: null, solids: [] }],
  joints: [{
    id: "slide", parent: "rail", child: "cart", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -3, most: 3 }, rest: 0, acceleration }] },
  }],
  sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "cart", frame: TRIAL_ORIGIN } }],
});

describe("Fitting joint rates at a target without bending its pose", (): void => {
  test("keeps the solved pose values exact even on a redundant manifold with a lower-cost pose", (): void => {
    const goal: IAutoMovieStagingGoal = {
      type: "goal",
      id: "pass",
      when: { type: "moment", at: atMoment("end") },
      aim: {
        type: "frame",
        in: TRIAL_WORLD,
        frame: onBody("arm", "tip"),
        hold: { x: OPEN, y: OPEN, z: { type: "held", value: HEIGHT }, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        velocity: { linear: { x: 1, y: 0, z: 0 } },
        speedTolerance: 0.01,
      },
    };
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "fit-rates-fixed",
        end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 1), goal],
      },
      (timed) => {
        // [-30, 60] meets z = sqrt(3) exactly, while [0, ~42.94] also meets it with less comfort cost.
        const initial: readonly [number, number] = [-30, 60];
        const pieces: readonly IAutoMovieResolvedPieces[] = [
          {
            body: 0,
            interval: LIFE,
            holder: -1,
            place: standCurve("place", [0, 0, 0], LIFE),
            attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
            coordinates: [
              lineCurve("scalar", 0, 1, [0], [initial[0]]),
              lineCurve("scalar", 0, 1, [0], [initial[1]]),
            ],
            still: Float64Array.of(0, 0),
          },
        ];
        const added = layAdded(timed, pieces, null);
        const pose = {
          bodies: [
            {
              body: 0,
              root: TRIAL_ORIGIN,
              values: Float64Array.from(initial),
              velocity: null,
              rates: null,
            },
          ],
        };
        const target: IPosedTarget = {
          second: 1,
          statements: [2],
          open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
          roots: [],
          laid: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
          near: pose,
          starts: () => "rest",
          knot: { second: 1, pose, asked: [], parts: [] },
        };
        const plans: readonly IApproachPlan[] = [0, 1].map((freedom) => ({
          body: 0,
          freedom,
          start: 0,
          until: 1,
          stands: false,
          paced: null,
          meets: [
            {
              target: 0,
              statement: 2,
              time: { begin: 0, peak: 0.5, share: null, stop: null },
              isBeginStated: false,
              beside: [],
            },
          ],
        }));
        const fitted = valueOf(fitRates(timed, { pieces, added }, [target], plans, 0));
        const values = fitted.target.knot.pose.bodies[0]!.values;
        const rates = fitted.target.knot.pose.bodies[0]!.rates!;
        assert.deepEqual(Array.from(values), [...initial]);
        // At [-30, 60], tipping X at 1 m/s requires non-zero joint rates.
        assert.ok(
          Math.sqrt(rates[0]! * rates[0]! + rates[1]! * rates[1]!) > 1,
        );
      },
    );
  });

  // The cart goes 0.1 m in 0.2 s and then on at 2 m/s. An even cubic ends that with (4 * 2 * 0.2 - 6 * 0.1) / 0.2² = 25 m/s².
  // From rest it could come with less than 1 m/s, so a stated begin tells its miss as well.
  test.each([[100, false], [20, false], [100, true]] as const)("what stays on a frame that moves on has its rate, with a limit of %s m/s² and a begin that is stated: %s", (acceleration, isBeginStated): void => {
    withTimed({
      ...TRIAL_SETTING, id: "stays-on", end: atMoment("end"),
      bodies: ["goes", "stays"].map((id) => placeBody(id, rail(id, acceleration), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("meet", 0.2), momentAt("end", 1),
        meetAt("holds", spanOf(atMoment("meet"), atMoment("end")), onBody("goes", "tip"), onBody("stays", "tip")),
      ],
    }, (timed) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [[-0.3, 1.7], [0, 0]].map(([from, to], body) => ({
        body, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [lineCurve("scalar", 0, 1, [from!], [to!])], still: Float64Array.of(0),
      }));
      const pose = { bodies: [0, 1].map((body) => ({ body, root: TRIAL_ORIGIN, values: Float64Array.of(0.1), velocity: null, rates: null })) };
      const own = [{ body: 1, root: false, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 0.2, statements: [3], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 0.2, pose, asked: [], parts: [] },
      };
      const plan: IApproachPlan = {
        body: 1, freedom: 0, start: 0, until: 1, stands: false, paced: null,
        meets: [{ target: 0, statement: 3, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated, beside: [] }],
      };
      const fitted = valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], [plan], 0));
      near(fitted.target.knot.pose.bodies.find(({ body }) => body === 1)!.rates![0]!, 2, 1e-6, "the rate of the frame");
    });
  });

  // A cart goes 1 m from rest in 2 s and is to pass its mark with 1.1 m/s, by a cubic with 0.7 m/s² at most.
  // Its mean speed is 0.5 m/s, and a movement that is fastest at the mark would have only 0.91 m/s there.
  test("a thing whose begin is stated takes a speed that its drive and the room behind its mark allow", (): void => {
    const TIME = { start: 0, end: 2 };
    withTimed({
      ...TRIAL_SETTING, id: "gains", end: atMoment("end"), bodies: [placeBody("cart", rail("cart", 2), {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 2), {
        type: "goal", id: "pass", when: { type: "moment", at: atMoment("end") },
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("cart", "tip"), hold: {}, velocity: { linear: { x: 1.1, y: 0, z: 0 } }, speedTolerance: 0.01 },
      }],
    }, (timed) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval: TIME, holder: -1, place: standCurve("place", [0, 0, 0], TIME), attitude: standCurve("attitude", [0, 0, 0, 1], TIME),
        coordinates: [lineCurve("scalar", 0, 2, [-1], [0])], still: Float64Array.of(-1),
      }];
      const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null }] };
      const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 2, statements: [2], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 2, pose, asked: [], parts: [] },
      };
      const plan: IApproachPlan = {
        body: 0, freedom: 0, start: 0, until: 2, stands: false, paced: null,
        meets: [{ target: 0, statement: 2, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
      };
      const fitted = valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], [plan], 0));
      near(fitted.target.knot.pose.bodies[0]!.rates![0]!, 1.1, 1e-6, "the speed at the mark");
    });
  });

  // Three hinges give the tip its speed in many ways. By the least rates the middle one turns back against its way.
  // An even cubic that ends so changes that rate by `(6 w - 4 v T) / T²`, here by more than its drive has.
  test("a joint that ends against its way stays within its acceleration where the others can take the speed", (): void => {
    const [from, to] = [[-50, -130, -70], [40, -30, 40]] as const;
    const ends = (acceleration: number | undefined): Float64Array => {
      const rig: IAutoMovieRig = createReachRig("arm", ["y", "y", "y"], 1, 0);
      const goal: IAutoMovieStagingGoal = {
        type: "goal", id: "pass", when: { type: "moment", at: atMoment("end") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"),
          hold: { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          velocity: { linear: { x: -1, y: 0, z: 0 } }, speedTolerance: 0.01,
        },
      };
      return withTimed({
        ...TRIAL_SETTING, id: "turns-back", end: atMoment("end"),
        bodies: [placeBody("arm", {
          ...rig,
          joints: rig.joints!.map((joint) => (joint.motion.type === "axes" && acceleration !== undefined
            ? { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, acceleration })) } }
            : joint)),
        }, {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 1), goal],
      }, (timed) => {
        const pieces: readonly IAutoMovieResolvedPieces[] = [{
          body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
          coordinates: from.map((value, index) => lineCurve("scalar", 0, 1, [value], [to[index]!])), still: Float64Array.from(from),
        }];
        const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.from(to), velocity: null, rates: null }] };
        const own = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }];
        const target: IPosedTarget = {
          second: 1, statements: [2], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 1, pose, asked: [], parts: [] },
        };
        const plans: readonly IApproachPlan[] = to.map((_, freedom) => ({
          body: 0, freedom, start: 0, until: 1, stands: false, paced: null,
          meets: [{ target: 0, statement: 2, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
        }));
        return valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], plans, 0)).target.knot.pose.bodies[0]!.rates!;
      });
    };
    const most: number = 700;
    const [free, kept] = [ends(undefined), ends(most)];
    const facts: string = JSON.stringify({ free: [...free], kept: [...kept] });
    const changes = (rates: Float64Array): readonly number[] => to.map((value, index) => Math.abs(6 * (value - from[index]!) - 4 * rates[index]!));
    assert.ok(Math.max(...changes(free)) > most, facts);
    assert.ok(Math.max(...changes(kept)) <= most + 1e-6, facts);
    // The hinges lie below the tip by the heights of the links behind them.
    const heights: readonly number[] = [40, 10, 50].map((degrees) => AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees)));
    for (const rates of [free, kept])
      near(rates.reduce((sum, rate, index) => sum + AutoMovieGeometryMath.radians(rate) * heights.slice(index).reduce((all, one) => all + one, 0), 0), -1, 0.01, `the speed of the tip ${facts}`);
  });

  test("shortens an unstated begin against the solved pose when a pose shift narrows the way past EASED_PRODUCT", (): void => {
    const goal: IAutoMovieStagingGoal = {
      type: "goal",
      id: "pass",
      when: { type: "moment", at: atMoment("end") },
      aim: {
        type: "frame",
        in: TRIAL_WORLD,
        frame: onBody("arm", "tip"),
        hold: { x: OPEN, y: OPEN, z: { type: "held", value: HEIGHT }, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        velocity: { linear: { x: 1, y: 0, z: 0 } },
        speedTolerance: 0.01,
      },
    };
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "fit-rates-shifted",
        end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 1), goal],
      },
      (timed) => {
        const pieces: readonly IAutoMovieResolvedPieces[] = [
          {
            body: 0,
            interval: LIFE,
            holder: -1,
            place: standCurve("place", [0, 0, 0], LIFE),
            attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
            coordinates: [
              lineCurve("scalar", 0, 1, [0], [10]),
              lineCurve("scalar", 0, 1, [0], [0]),
            ],
            still: Float64Array.of(0, 0),
          },
        ];
        const added = layAdded(timed, pieces, null);
        // Pre-solve way is 10 in 1 s (rate 29.5 => product 2.95 < 3).
        // Shifted post-solve value is 9.5 (rate 29.5 => product 3.105 > 3).
        const pose = {
          bodies: [
            {
              body: 0,
              root: TRIAL_ORIGIN,
              values: Float64Array.of(10, 0),
              velocity: null,
              rates: null,
            },
          ],
        };
        const target: IPosedTarget = {
          second: 1,
          statements: [2],
          open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
          roots: [],
          laid: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
          near: pose,
          starts: () => "rest",
          knot: { second: 1, pose, asked: [], parts: [] },
        };
        const plans: readonly IApproachPlan[] = [
          {
            body: 0,
            freedom: 0,
            start: 0,
            until: 1,
            stands: false,
            paced: null,
            meets: [
              {
                target: 0,
                statement: 2,
                time: { begin: 0, peak: 0.5, share: null, stop: null },
                isBeginStated: false,
                beside: [],
              },
            ],
          },
        ];
        const shiftedTimed = {
          ...timed,
          passes: {
            ...timed.passes,
            solvePose: (unit: string, asked: Parameters<typeof timed.passes.solvePose>[1]) => {
              const solved = timed.passes.solvePose(unit, asked);
              if (!solved.success) return solved;
              return {
                ...solved,
                value: {
                  ...solved.value,
                  pose: {
                    bodies: solved.value.pose.bodies.map((one) => ({
                      ...one,
                      values: Float64Array.of(9.5, one.values[1]!),
                      rates: Float64Array.of(29.5, 0),
                    })),
                  },
                },
              };
            },
          },
        };
        const fitted = valueOf(fitRates(shiftedTimed, { pieces, added }, [target], plans, 0));
        const begin: number = fitted.plans[0]!.meets[0]!.time.begin;
        assert.ok(begin > 0, `expected begin > 0, got ${begin}`);
        const seconds: number = 1 - begin;
        assert.ok(29.5 * seconds < EASED_PRODUCT * 9.5, `product ${(29.5 * seconds) / 9.5} should stay below ${EASED_PRODUCT}`);
        near(fitted.target.knot.pose.bodies[0]!.values[0]!, 9.5, 1e-9, "shifted pose value");
      },
    );
  });
});
