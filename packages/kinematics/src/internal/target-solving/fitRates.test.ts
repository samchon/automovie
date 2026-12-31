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
import { readPose } from "../frame-moving/readPose";
import { knotCurve } from "../least-work/knotCurve";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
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
import { leadTargets } from "./leadTargets";
import { listSliding } from "./listSliding";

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
  test.each([-1, 1])("a held load needs its flight speed at release in direction %d", (sign) => {
    const load = createBlockRig({ id: "load", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: 1, sites: [] });
    const release = atMoment("release");
    withTimed({
      ...TRIAL_SETTING, id: "delivery", gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
      bodies: [placeBody("slide", rail("track", 100), {}, true), placeBody("weight", load)],
      statements: [
        momentAt("begin", 0), momentAt("release", 0.5), momentAt("arrival", 1), momentAt("end", 1.5),
        {
          type: "relation", id: "carry", meet: "frames", during: spanOf(atMoment("begin"), release),
          a: onBody("slide", "tip"), b: onBody("weight"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN }, lead: 1,
        },
        goalOnPlace("go", release, onBody("weight"), { x: 0.1 * sign, y: 0, z: 0 }),
        goalOnPlace("there", atMoment("arrival"), onBody("weight"), { x: 0.6 * sign, y: 0, z: 0 }),
      ],
    }, (timed) => {
      let movement: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      for (const step of timed.steps.keys())
        ({ movement } = leadTargets(timed, valueOf(firstWay(timed, movement, step)), step));
      const left = valueOf(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces,
        bodies: [0, 1], second: 0.5, side: "left",
      }));
      near(left.bodies[0]!.values[0]!, 0.1 * sign, 0.001, "release position");
      near(left.bodies[0]!.rates![0]!, sign, 0.002, "carrier rate");
      near(left.bodies[1]!.velocity!.linear.x, sign, 0.002, "load rate before release");
    });
  });

  test.each([true, false])("the base releases at the flight rate only when the carrier can yield, free %s", (free) => {
    const load = createBlockRig({ id: "load", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: 1, sites: [] });
    const release = atMoment("release");
    withTimed({
      ...TRIAL_SETTING, id: "cast", gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
      bodies: [placeBody("slide", rail("track", 100), {}, true), placeBody("weight", load)],
      statements: [
        momentAt("begin", 0), momentAt("release", 0.5), momentAt("arrival", 1), momentAt("end", 1.5),
        {
          type: "base", id: "draw", body: "slide", during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "keyed" },
          keys: [
            { at: atMoment("begin"), values: [{ of: "slide", axis: "along", value: 0, rate: 0 }] },
            { at: release, values: [{ of: "slide", axis: "along", value: 0.1, rate: 0 }] },
          ],
        },
        {
          type: "relation", id: "carry", meet: "frames", during: spanOf(atMoment("begin"), release),
          a: onBody("slide", "tip"), b: onBody("weight"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          ...(free ? {} : { lead: 1 }),
        },
        goalOnPlace("there", atMoment("arrival"), onBody("weight"), { x: 0.6, y: 0, z: 0 }),
      ],
    }, (timed) => {
      let movement: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      for (const step of timed.steps.keys())
        ({ movement } = leadTargets(timed, valueOf(firstWay(timed, movement, step)), step));
      const left = valueOf(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces,
        bodies: [0, 1], second: 0.5, side: "left",
      }));
      near(left.bodies[0]!.values[0]!, 0.1, 0.001, "release position");
      near(left.bodies[0]!.rates![0]!, free ? 1 : 0, 0.002, "carrier rate");
      near(left.bodies[1]!.velocity!.linear.x, free ? 1 : 0, 0.002, "load rate before release");
    });
  });

  test("a moving pair shares its travel but must also share a short vertical stroke", (): void => {
    withTimed({
      ...TRIAL_SETTING, id: "stroke", end: atMoment("end"),
      bodies: ["board", "arm"].map((id) => placeBody(id, rail(id, 100))),
      statements: [
        momentAt("begin", 0.2875), momentAt("release", 0.5625), momentAt("end", 1),
        meetAt("touch", spanOf(atMoment("begin"), atMoment("release")), onBody("board", "tip"), onBody("arm", "tip")),
      ],
    }, (timed) => {
      const moving = (body: number, follows: boolean): IAutoMovieResolvedPieces => ({
        body, interval: LIFE, holder: -1,
        place: knotCurve("place", [0, 0.2875, 0.3, 0.55, 0.5625, 1].map((second) => ({
          second, value: [0.5 * second - 0.16, follows && second >= 0.3 && second <= 0.55 ? 1.01 : 1.02, 0.32],
          rate: [0.5, 0, 0],
        }))),
        attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [standCurve("scalar", [0], LIFE)], still: Float64Array.of(0),
      });
      const board = moving(0, true);
      const laid = [{ body: 1, root: true, coordinates: Int32Array.of(0) }];
      for (const follows of [true, false]) {
        const pair = [board, moving(1, follows)];
        for (const second of [0.2875, 0.29375, 0.3, 0.45, 0.55, 0.55625, 0.5625]) {
          const slips = !follows && (second === 0.29375 || second === 0.55625);
          assert.deepEqual(valueOf(listSliding(timed, pair, { second, laid })), slips ? [3] : []);
        }
      }
    });
  });

  test("an ongoing hold on the same moving body keeps a planted tip when another way ends", (): void => {
    withTimed({
      ...TRIAL_SETTING, id: "moving-rail", end: atMoment("end"),
      bodies: [placeBody("rail", rail("rail", 100))],
      statements: [
        momentAt("begin", 0), momentAt("meet", 0.5), momentAt("end", 1),
        meetAt("rests", spanOf(atMoment("begin"), atMoment("end")), TRIAL_WORLD, onBody("rail", "tip")),
        meetAt("opens", spanOf(atMoment("begin"), atMoment("end")), TRIAL_WORLD, onBody("rail", "tip"), { hold: { x: OPEN } }),
      ],
    }, (timed) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval: LIFE, holder: -1, place: lineCurve("place", 0, 1, [-0.12, 0, 0], [0.12, 0, 0]),
        attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [standCurve("scalar", [0], LIFE)], still: Float64Array.of(0),
      }];
      const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null }] };
      const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 0.5, statements: [], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 0.5, pose, asked: [], parts: [] },
      };
      assert.deepEqual(valueOf(listSliding(timed, pieces, target)), [3]);
      const matched = [{ ...pieces[0]!, coordinates: [lineCurve("scalar", 0, 1, [0.12], [-0.12])] }];
      assert.deepEqual(valueOf(listSliding(timed, matched, target)), []);
      assert.deepEqual(valueOf(listSliding(timed, pieces, { ...target, laid: [] })), []);
      const plan: IApproachPlan = {
        body: 0, freedom: 0, start: 0, until: 1, stands: false, paced: null,
        meets: [{ target: 0, statement: 3, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
      };
      const fitted = valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], [plan], 0));
      near(fitted.target.knot.pose.bodies[0]!.rates![0]!, -0.24, 1e-9, "the tip stays still on the moving rail");
    });
  });

  test("a way hands a coordinate back at the outgoing rate only when the base resumes at the target", (): void => {
    withTimed({
      ...TRIAL_SETTING, id: "hand-back", end: atMoment("end"),
      bodies: [placeBody("arm", rail("arm", 100), {}, true)],
      statements: [momentAt("begin", 0), momentAt("meet", 0.5), momentAt("end", 1), {
        type: "goal", id: "there", when: { type: "moment", at: atMoment("meet") },
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: { x: { type: "held", value: 0.1 } } },
      }],
    }, (timed) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [standCurve("scalar", [0], LIFE)], still: Float64Array.of(0),
      }];
      const based = [{ ...pieces[0]!, coordinates: [lineCurve("scalar", 0, 1, [0], [0.2])] }];
      const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0.1), velocity: null, rates: null }] };
      const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 0.5, statements: [3], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 0.5, pose, asked: [], parts: [] },
      };
      const plan: IApproachPlan = {
        body: 0, freedom: 0, start: 0, until: 0.5, stands: false, paced: null,
        meets: [{ target: 0, statement: 3, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
      };
      const movement = { pieces, added: layAdded(timed, pieces, null) };
      const fitted = valueOf(fitRates(timed, movement, [target], [plan], 0, based));
      near(fitted.target.knot.pose.bodies[0]!.rates![0]!, 0.2, 1e-9, "the base rate");
      assert.equal(valueOf(fitRates(timed, movement, [target], [{ ...plan, until: 1 }], 0, based)).target, target);
    });
  });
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

  test.each([0.9999, 0.5])("a slide at %s m can take only the return rate with room before it", (at): void => {
    const rig = rail("track", 100);
    const joint = rig.joints![0]!;
    assert.ok(joint.motion.type === "axes");
    const { acceleration, ...axis } = joint.motion.axes[0]!;
    assert.equal(acceleration, 100);
    const two: IAutoMovieRig = {
      ...rig, links: [...rig.links, { id: "middle", mass: null, solids: [] }],
      joints: [
        { ...joint, child: "middle", motion: { type: "axes", axes: [{ ...axis, range: { least: 0, most: 1 }, rest: at }] } },
        { ...joint, id: "last", parent: "middle", motion: { type: "axes", axes: [axis] } },
      ],
    };
    withTimed({
      ...TRIAL_SETTING, id: "returns", end: atMoment("end"), bodies: [placeBody("track", two, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 0.5), {
        type: "goal", id: "pass", when: { type: "moment", at: atMoment("end") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("track", "tip"), hold: { x: { type: "held", value: at } },
          velocity: { linear: { x: -1, y: 0, z: 0 } }, speedTolerance: 0.001,
        },
      }],
    }, (timed) => {
      const interval = { start: 0, end: 0.5 };
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval, holder: -1, place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [at, 0].map((value) => standCurve("scalar", [value], interval)), still: Float64Array.of(at, 0),
      }];
      const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(at, 0), velocity: null, rates: null }] };
      const own = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
      const target: IPosedTarget = {
        second: 0.5, statements: [2], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 0.5, pose, asked: [], parts: [] },
      };
      const plans: readonly IApproachPlan[] = [0, 1].map((freedom) => ({
        body: 0, freedom, start: 0, until: 0.5, stands: false, paced: null,
        meets: [{ target: 0, statement: 2, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
      }));
      const fitted = valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], plans, 0));
      const [first, second] = fitted.target.knot.pose.bodies[0]!.rates!;
      // The peak of t²(1−t) is 4/27. With 0.1 mm room over 0.5 s only 1.35 mm/s fits.
      assert.ok(first! < 0 && -first! <= (27 * (1 - at)) / 2 + 1e-9, String(first));
      near(first! + second!, -1, 1e-9, "the tip still comes back at the requested rate");
      if (at === 0.5) assert.ok(second! < 0, "both slides share the return");
    });
  });

  // A cart goes 1 m from rest in 2 s and is to pass its mark with 1.1 m/s, by a cubic with 0.7 m/s² at most.
  // Its mean speed is 0.5 m/s, and a movement that is fastest at the mark would have only 0.91 m/s there.
  test.each([1, -1])("a keyed cart leaving at twice its mean rate has a bound at both ends, sign %d", (sign) => {
    for (const [pace, explicit] of [[{ type: "keyed" }, false], [{ type: "even", ramp: 0.25 }, false], [{ type: "keyed" }, true]] as const) {
      const speed = 0.4 * sign;
      withTimed({
        ...TRIAL_SETTING, id: "pace", end: atMoment("end"),
        bodies: [placeBody("cart", rail("cart", 3), {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 1), {
          type: "keys", id: "way", body: "cart", pace,
          keys: [
            { at: atMoment("begin"), values: [{ of: "slide", value: 0 }] },
            { at: atMoment("end"), values: [{ of: "slide", value: sign, ...(explicit ? { rate: 0 } : {}) }] },
          ],
        }, {
          type: "goal", id: "pass", when: { type: "moment", at: atMoment("end") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("cart", "tip"), hold: {}, velocity: { linear: { x: speed, y: 0, z: 0 } }, speedTolerance: 0.01 },
        }],
      }, (timed) => {
        const pieces: readonly IAutoMovieResolvedPieces[] = [{
          body: 0, interval: LIFE, holder: -1, still: Float64Array.of(0),
          place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
          coordinates: [knotCurve("scalar", [
            { second: 0, value: [0], rate: [2 * sign] },
            { second: 1, value: [sign], rate: [0] },
          ])],
        }];
        const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(sign), velocity: null, rates: null }] };
        const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
        const target: IPosedTarget = {
          second: 1, statements: [3], open: own, roots: [], laid: own, near: pose, starts: () => "rest",
          knot: { second: 1, pose, asked: [], parts: [] },
        };
        const plan: IApproachPlan = {
          body: 0, freedom: 0, start: 0, until: 1, stands: false, paced: { statement: 2, interval: LIFE },
          meets: [{ target: 0, statement: 3, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
        };
        const asked: (readonly number[] | null)[] = [];
        const parts: string[][] = [];
        const result = valueOf(fitRates({
          ...timed, passes: {
            ...timed.passes,
            solvePose: (unit, request) => {
              const { rates } = request;
              parts.push(Array.from(request.part.statements, (n) => request.staging.statements[n]!.statement.type));
              asked.push(rates === null ? null : [rates.least[0]!, rates.most[0]!]);
              return timed.passes.solvePose(unit, request);
            },
          },
        }, { pieces, added: layAdded(timed, pieces, null) }, [target], [plan], 0));
        // The stated speed takes precedence over the bounds. Inspect the
        // bounds actually passed to the solver as well as its answer.
        const detail = JSON.stringify({ pace, explicit, parts, asked });
        near(result.target.knot.pose.bodies[0]!.rates![0]!, explicit ? 0 : speed, 1e-6, "cart speed " + detail);
        assert.ok(asked.length > 0);
        if (pace.type === "even") assert.equal(asked[0], null);
        else {
          assert.ok(parts.some((part) => part.includes("keys") && part.includes("goal")), detail);
          const bounds = asked[0]!;
          const least = sign > 0 ? -0.25 : -0.5;
          const most = sign > 0 ? 0.5 : 0.25;
          near(bounds[0]!, least, 1e-12, "least cubic rate");
          near(bounds[1]!, most, 1e-12, "greatest cubic rate");
          assert.ok(sign < least || sign > most);
        }
      });
    }
  });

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
        assert.equal(fitted.plans[0]!.meets[0]!.delay?.begin, 0);
        assert.equal(fitted.plans[0]!.meets[0]!.delay?.delayed, begin);
        const seconds: number = 1 - begin;
        assert.ok(29.5 * seconds < EASED_PRODUCT * 9.5, `product ${(29.5 * seconds) / 9.5} should stay below ${EASED_PRODUCT}`);
        near(fitted.target.knot.pose.bodies[0]!.values[0]!, 9.5, 1e-9, "shifted pose value");
      },
    );
  });

  test("caps a stated speed wish at a coordinate's declared speed limit even when range and acceleration allow more", (): void => {
    const capped: IAutoMovieRig = {
      ...rail("cart", 100),
      joints: [{
        id: "slide", parent: "rail", child: "cart", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -3, most: 3 }, rest: 0, speed: 2, acceleration: 100 }] },
      }],
    };
    withTimed({
      ...TRIAL_SETTING, id: "speed-cap", end: atMoment("end"),
      bodies: [placeBody("cart", capped, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 1), {
        type: "goal", id: "fast", when: { type: "moment", at: atMoment("end") },
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("cart", "tip"), hold: { x: { type: "held", value: 1 } }, velocity: { linear: { x: 2.3, y: 0, z: 0 } }, speedTolerance: 0.01 },
      }],
    }, (timed) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval: LIFE, holder: -1,
        place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [lineCurve("scalar", 0, 1, [0], [1])], still: Float64Array.of(0),
      }];
      const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(1), velocity: null, rates: null }] };
      const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 1, statements: [2], open: own, roots: [], laid: own, near: pose, starts: () => "rest",
        knot: { second: 1, pose, asked: [], parts: [] },
      };
      const plan: IApproachPlan = {
        body: 0, freedom: 0, start: 0, until: 1, stands: false, paced: null,
        meets: [{ target: 0, statement: 2, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
      };
      const fitted = valueOf(fitRates(timed, { pieces, added: layAdded(timed, pieces, null) }, [target], [plan], 0));
      const rate: number = fitted.target.knot.pose.bodies[0]!.rates![0]!;
      assert.ok(rate <= 2 + 1e-9, `expected rate <= 2 (declared speed limit), got ${rate}`);
    });
  });
});
