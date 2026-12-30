import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { keepRoot } from "../test/trial/keepRoot";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { rateSides } from "./rateSides";
import { solveSecond } from "./solveSecond";

const HALF: number = 0.5;
const HEIGHT: number = Math.sqrt(3);
const LIFE = { start: 0, end: 1 };
const OPEN = { type: "open" } as const;
const key = (moment: string, value: number, rate: number) => ({ at: atMoment(moment), value, rate });

/** The tip of an arm is where the world has it, at a place along X and at one height. */
const holds = (id: string, from: string, to: string, x: IAutoMovieDirections["x"]): IAutoMovieStagingStatement => ({
  type: "relation", id, during: spanOf(atMoment(from), atMoment(to)), meet: "frames", a: TRIAL_WORLD, b: onBody("arm", "tip"),
  hold: { x, y: OPEN, z: { type: "held", value: HEIGHT }, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
});
/** It goes along X by a metre a second and is at 0 after half a second. */
const GOES: IAutoMovieStagingStatement = holds("goes", "begin", "half", { type: "held", value: { keys: [key("begin", -HALF, 1), key("half", 0, 1)] } });
const STANDS: IAutoMovieStagingStatement = holds("stands", "half", "end", { type: "held", value: 0 });

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The second at which the statements meet, on an arm that stands bent with its tip there. */
function solve(
  statements: readonly IAutoMovieStagingStatement[],
  rate: readonly [left: number, right: number] = [0, 0],
  root: boolean = false,
): ISolvedKnot {
  return withTimed({
    ...TRIAL_SETTING, id: "sides", end: atMoment("end"), bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, !root)],
    statements: [momentAt("begin", 0), momentAt("half", HALF), momentAt("end", 1), ...statements],
  }, (timed) => {
    const [left, right] = rate;
    const pieces = [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), still: Float64Array.of(-30, 60),
      coordinates: [left === right ? null : {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, HALF, 1), coefficients: Float64Array.of(-30 - left * HALF, left, 0, 0, -30, right, 0, 0),
      }, null],
    }];
    const coordinates = root ? new Int32Array(0) : Int32Array.of(0, 1);
    const asked = { unit: "test/half", pieces, open: [{ body: 0, root, coordinates }], solved: [] };
    return valueOf(rateSides(timed, asked, valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }))));
  });
}
const ratesOf = ({ pose, before }: ISolvedKnot): readonly (readonly number[])[] => [before ?? pose, pose].map(({ bodies }) => Array.from(bodies[0]!.rates!));

describe("The rates on both sides of a second", (): void => {
  // Both parts of the arm lean by 30 degrees, one to each side. So a turn of the first hinge alone moves
  // the tip along X, by the height for each radian.
  const speed: number = 180 / Math.PI / HEIGHT;
  const exact: number = 1e-3 * speed;

  test("two pieces that differ by rounding have one rate, and a jump has two", (): void => {
    const through: IAutoMovieStagingStatement = holds("through", "begin", "end", OPEN);
    assert.equal(solve([through], [1e-12, 0]).before, undefined);
    assert.notEqual(solve([through], [1, 0]).before, undefined);
  });

  test("a jump on another arm splits the rate only if the hold reads that arm", (): void => {
    for (const follows of [true, false])
      withTimed({
        ...TRIAL_SETTING, id: "neighbours", end: atMoment("end"),
        bodies: ["arm", "other"].map((id) => placeBody(id, createReachRig(id, ["y"], 1, 0), {}, true)),
        statements: [
          momentAt("begin", 0), momentAt("half", HALF), momentAt("end", 1),
          {
            type: "relation", id: "through", meet: "frames", during: spanOf(atMoment("begin"), atMoment("end")),
            a: follows ? onBody("other", "tip") : TRIAL_WORLD, b: onBody("arm", "tip"),
            hold: { x: { type: "held", value: 0 }, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          },
        ],
      }, (timed) => {
        const pieces = [0, 1].map((body): IAutoMovieResolvedPieces => ({
          body, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE),
          attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), still: Float64Array.of(0),
          coordinates: [body === 0 ? null : {
            kind: "scalar", width: 1, times: Float64Array.of(0, HALF, 1),
            coefficients: Float64Array.of(-15, 30, 0, 0, 0, 0, 0, 0),
          }],
        }));
        const asked = {
          unit: "neighbours/half", pieces, solved: [],
          open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        };
        const knot = valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }));
        const sided = valueOf(rateSides(timed, asked, knot));
        if (follows) near(sided.before!.bodies[0]!.rates![0]!, 30, 1e-6, "the arm follows the other");
        else assert.equal(sided, knot);
      });
  });

  test.each([1, -1])("a translating holder releases an aligned load at %d m/s with or without free turns", (speed) => {
    const half = { x: 0.1, y: 0.2, z: 0.3 };
    const load = createBlockRig({ id: "load", half, mass: 2, sites: [] });
    const failures: string[] = [];
    for (const hold of [{}, { turnX: OPEN, turnY: OPEN, turnZ: OPEN }])
      withTimed({
        ...TRIAL_SETTING, id: "translating", end: atMoment("end"),
        bodies: [placeBody("bar", load, {}, true), placeBody("weight", load)],
        statements: [
          momentAt("begin", 0), momentAt("release", HALF), momentAt("end", 1),
          {
            type: "relation", id: "ride", meet: "frames", during: spanOf(atMoment("begin"), atMoment("release")),
            a: onBody("bar"), b: onBody("weight"), hold, lead: 1,
          },
        ],
      }, (timed) => {
        const holder = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation");
        const piece = (body: number, start: number, end: number, by: number): IAutoMovieResolvedPieces => ({
          body, holder: by, interval: { start, end },
          place: standCurve("place", [0, 0, 0], { start, end }),
          attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
          coordinates: [], still: new Float64Array(0),
        });
        const pieces = [
          { ...piece(0, 0, 1, -1), place: lineCurve("place", 0, 1, [-HALF * speed, 0, 0], [HALF * speed, 0, 0]) },
          piece(1, 0, HALF, holder), piece(1, HALF, 1, -1),
        ];
        const asked = {
          unit: "load/release", pieces, solved: [],
          open: [{ body: 1, root: true, coordinates: new Int32Array() }],
        };
        for (const side of ["left", "right"] as const) {
          const pose = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1], second: HALF, side }));
          near(pose.bodies[1]!.velocity!.linear.x, side === "left" ? speed : 0, 1e-9, "uncorrected motion");
          const common = valueOf(solveSecond(timed, { ...asked, second: HALF, near: pose, stated: () => true }));
          const sided = valueOf(rateSides(timed, asked, common));
          for (const [name, state] of [
            ["common", common.pose], ["before", sided.before ?? sided.pose], ["after", sided.pose],
          ] as const) {
            const velocity = state.bodies.find(({ body }) => body === 1)!.velocity!;
            if (!(Math.abs(velocity.linear.x - speed) <= 1e-9))
              failures.push(`${JSON.stringify(hold)} ${side} ${name} got ${velocity.linear.x}`);
            for (const rate of Object.values(velocity.angular)) near(rate, 0, 1e-9, "no angular impulse");
          }
        }
      });
    assert.deepEqual(failures, []);
  });

  test("a simultaneous contact on another body gives a released load no impulse", () => {
    const rig = createBlockRig({ id: "load", half: { x: 0.1, y: 0.2, z: 0.3 }, mass: 1, sites: [] });
    return withTimed({
      ...TRIAL_SETTING, id: "simultaneous", end: atMoment("end"),
      bodies: [placeBody("bar", rig, {}, true), placeBody("weight", rig), placeBody("other", rig)],
      statements: [
        momentAt("begin", 0), momentAt("half", HALF), momentAt("end", 1),
        {
          type: "relation", id: "ride", meet: "frames", during: spanOf(atMoment("begin"), atMoment("half")),
          a: onBody("bar"), b: onBody("weight"), lead: 1,
        },
        {
          type: "relation", id: "stop", meet: "frames", during: spanOf(atMoment("half"), atMoment("end")),
          a: TRIAL_WORLD, b: onBody("other"), lead: 1,
        },
      ],
    }, (timed) => {
      const holder = timed.staging.statements.findIndex(({ statement }) => statement.id === "ride");
      const piece = (body: number, start: number, end: number, by = -1): IAutoMovieResolvedPieces => ({
        body, holder: by, interval: { start, end },
        place: standCurve("place", [0, 0, 0], { start, end }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
        coordinates: [], still: new Float64Array(),
      });
      const pieces = [
        { ...piece(0, 0, 1), place: lineCurve("place", 0, 1, [-HALF, 0, 0], [HALF, 0, 0]) },
        piece(1, 0, HALF, holder), piece(1, HALF, 1),
        { ...piece(2, 0, HALF), place: lineCurve("place", 0, HALF, [0, HALF, 0], [0, 0, 0]) },
        piece(2, HALF, 1),
      ];
      const props = {
        unit: "load/others", pieces, solved: [],
        open: [1, 2].map((body) => ({ body, root: true, coordinates: new Int32Array() })),
      };
      const common = valueOf(solveSecond(timed, { ...props, second: HALF, stated: () => true }));
      const knot = valueOf(rateSides(timed, props, common));
      assert.ok(knot.before);
      for (const pose of [knot.before, knot.pose])
        near(pose.bodies[1]!.velocity!.linear.x, 1, 1e-9, "load keeps the carrier velocity");
      near(knot.before.bodies[2]!.velocity!.linear.y, -1, 1e-9, "other body arrives");
      near(knot.pose.bodies[2]!.velocity!.linear.y, 0, 1e-9, "other body stops");
    });
  });

  test.each([30, -10, 0])("a rigid release into free space inherits the carrier rate once at %d degrees per second", (rate) => {
    const box = createBlockRig({ id: "load", half: { x: 0.1, y: 0.2, z: 0.3 }, mass: 1, sites: [] });
    const missed: string[] = [];
    for (const axis of ["x", "y"] as const)
      withTimed({
        ...TRIAL_SETTING, id: "release", end: atMoment("end"),
        bodies: [placeBody("carrier", createReachRig("link", [axis], 1, 0), {}, true), placeBody("item", box)],
        statements: [
          momentAt("begin", 0), momentAt("release", HALF), momentAt("end", 1),
          {
            type: "relation", id: "ride", meet: "frames", during: spanOf(atMoment("begin"), atMoment("release")),
            a: onBody("carrier", "tip"), b: onBody("item"),
          },
        ],
      }, (timed) => {
        const holder = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation");
        assert.ok(holder >= 0);
        const carried = (start: number, end: number, by: number): IAutoMovieResolvedPieces => ({
          body: 1, holder: by, interval: { start, end },
          place: standCurve("place", [0, 0, 1], { start, end }),
          attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
          coordinates: [], still: new Float64Array(0),
        });
        // The following rest is the uncorrected world pose. It specifies no impact or departure speed.
        const pieces: readonly IAutoMovieResolvedPieces[] = [
          {
            body: 0, holder: -1, interval: LIFE,
            place: standCurve("place", [0, 0, 0], LIFE),
            attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
            coordinates: [lineCurve("scalar", 0, 1, [-HALF * rate], [HALF * rate])], still: Float64Array.of(0),
          },
          carried(0, HALF, holder), carried(HALF, 1, -1),
        ];
        const sideAt = (side: "left" | "right") => valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1], second: HALF, side,
        }));
        const left = sideAt("left");
        const right = sideAt("right");
        const tangent = axis === "x" ? "y" : "x";
        const linear = (axis === "x" ? -1 : 1) * rate * Math.PI / 180;
        near(left.bodies[1]!.velocity!.angular[axis], rate, 1e-9, "arriving rotation");
        near(left.bodies[1]!.velocity!.linear[tangent], linear, 1e-9, "arriving translation");
        near(right.bodies[1]!.velocity!.angular[axis], 0, 1e-9, "the uncorrected rest");
        const asked = {
          unit: "ride/release", pieces, solved: [],
          open: [{ body: 1, root: true, coordinates: new Int32Array() }],
        };
        for (const nearPose of [left, right]) {
          const common = valueOf(solveSecond(timed, { ...asked, second: HALF, near: nearPose, stated: () => true }));
          const sided = valueOf(rateSides(timed, asked, common));
          for (const [side, pose] of [
            ["solved", common.pose], ["before", sided.before ?? sided.pose], ["after", sided.pose],
          ] as const) {
            const velocity = pose.bodies.find(({ body }) => body === 1)!.velocity!;
            if (!(Math.abs(velocity.angular[axis] - rate) <= 1e-9 && Math.abs(velocity.linear[tangent] - linear) <= 1e-9))
              missed.push(`${axis} ${nearPose === left ? "left" : "right"} ${side} got ${velocity.angular[axis]} and ${velocity.linear[tangent]}`);
          }
        }
      });
    assert.deepEqual(missed, []);
  });

  test("a release to an overlapping rigid holder keeps the solved velocity on the entering side", (): void => {
    const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.2, z: 0.3 }, mass: 1, sites: [] });
    for (const axis of ["x", "y"] as const)
      for (const [rate, based] of [[30, false], [-10, false], [25, true]] as const)
        withTimed({
          ...TRIAL_SETTING,
          id: "carry",
          end: atMoment("end"),
          bodies: [
            placeBody("bed", box, {}, true),
            placeBody("arm", createReachRig("arm", [axis], 1, 0), {}, true),
            placeBody("load", box),
          ],
          statements: [
            momentAt("begin", 0), momentAt("close", 0.4), momentAt("half", HALF), momentAt("end", 1),
            ...(based ? [baseOf("ride", "load", spanOf(atMoment("begin")), [], {
              root: { in: onBody("arm", "tip"), keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] },
            })] : []),
            {
              type: "relation", id: "rests", meet: "frames", during: spanOf(atMoment("begin"), atMoment("half")),
              a: onBody("bed"), b: onBody("load"),
            },
            {
              type: "relation", id: "carries", meet: "frames", during: spanOf(atMoment("close")),
              a: onBody("arm", "tip"), b: onBody("load"),
            },
          ],
        }, (timed) => {
          const at = (body: number, holder: number, start: number, end: number, z: number): IAutoMovieResolvedPieces => ({
            body, holder, interval: { start, end },
            place: standCurve("place", [0, 0, z], { start, end }),
            attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
            coordinates: [], still: new Float64Array(0),
          });
          const pieces: readonly IAutoMovieResolvedPieces[] = [
            at(0, -1, 0, 1, 1),
            {
              ...at(1, -1, 0, 1, 0),
              still: Float64Array.of(0),
              coordinates: [based ? {
                kind: "scalar", width: 1, times: Float64Array.of(0, HALF, 1),
                coefficients: Float64Array.of(0, 0, 0, 0, 0, rate, 0, 0),
              } : lineCurve("scalar", 0, 1, [-HALF * rate], [HALF * rate])],
            },
            ...timed.holders.filter(({ body }) => body === 2).map(({ holder, phase }) => {
              const { start, end } = timed.schedule.phases[phase]!.interval;
              return at(2, holder, start, end, start < 0.4 ? 0 : 1);
            }),
          ];
          const open = [
            { body: 1, root: false, coordinates: Int32Array.of(0) },
            { body: 2, root: true, coordinates: new Int32Array(0) },
          ];
          const asked = { unit: "carry/half", pieces, open, solved: [] };
          const common: ISolvedKnot = based ? {
            second: HALF, asked: [], parts: [],
            pose: valueOf(readPose({
              passes: timed.passes, staging: timed.staging, pieces,
              bodies: timed.staging.bodies.keys(), second: HALF, side: "right",
            })),
          } : valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }));
          const sided = valueOf(rateSides(timed, asked, common));
          if (based)
            near(sided.pose.bodies[2]!.velocity!.angular[axis], rate, 1e-9, "the base follows the departing carrier");
          for (const pose of based ? [sided.before ?? sided.pose] : [common.pose, sided.before ?? sided.pose, sided.pose]) {
            const speed = pose.bodies.find((one) => one.body === 2)!.velocity!;
            near(speed.angular[axis], 0, 1e-9, "the supported load stays upright");
            near(speed.linear[axis === "x" ? "y" : "x"], 0, 1e-9, "the supported load stays in place");
          }
        });
  });

  test("what goes until then and stands from then on has one place and two rates", (): void => {
    const knot: ISolvedKnot = solve([GOES, STANDS]);
    const [before, after] = ratesOf(knot);
    near(before![0]!, speed, exact, "the first hinge before");
    near(before![1]!, 0, exact, "the second hinge before");
    after!.forEach((rate) => near(rate, 0, exact, "a hinge behind"));
    assert.deepEqual(knot.before!.bodies[0]!.values, knot.pose.bodies[0]!.values);
  });

  test("one rate serves both where one side asks for nothing of its own", (): void => {
    const alone: ISolvedKnot = solve([GOES]);
    assert.equal(alone.before, undefined);
    near(ratesOf(alone)[1]![0]!, speed, exact, "the hinge goes on");
    const rests: ISolvedKnot = solve([holds("rests", "begin", "half", { type: "held", value: 0 }), STANDS]);
    ratesOf(rests).flat().forEach((rate) => near(rate, 0, exact, "a hinge at rest"));
  });

  test("a jump of the movement below stays as it is", (): void => {
    const [before, after] = ratesOf(solve([], [20, -10]));
    near(before![0]!, 20, 1e-9, "the rate before the blow");
    near(after![0]!, -10, 1e-9, "the rate behind it");
  });

  test("a jump of the movement below breaks no hold, and behind one that ends it is there in full", (): void => {
    const ended: ISolvedKnot = solve([GOES], [20, -10]);
    const [before, after] = ratesOf(ended);
    near(before![0]!, speed, exact, "the held side of the first hinge");
    near(before![1]!, 0, exact, "the held side of the second hinge");
    near(after![0]!, speed - 30, exact, "the first hinge behind the hold");
    const through: ISolvedKnot = solve([holds("through", "begin", "end", { type: "held", value: { keys: [key("begin", -HALF, 1), key("end", HALF, 1)] } })], [20, -10]);
    for (const [first, second] of ratesOf(through)) {
      near(first!, speed, exact, "the first hinge in the hold");
      near(second!, 0, exact, "the second hinge in the hold");
    }
  });

  test("a thing that is let go where its bearer stops at once leaves with the speed that both had", (): void => {
    const rate: number = 60;
    const box = createBlockRig({ id: "load", half: { x: 0.1, y: 0.2, z: 0.3 }, mass: 1, sites: [] });
    withTimed({
      ...TRIAL_SETTING, id: "throws", end: atMoment("end"),
      bodies: [placeBody("carrier", createReachRig("link", ["x"], 1, 0), {}, true), placeBody("item", box)],
      statements: [
        momentAt("begin", 0), momentAt("release", HALF), momentAt("end", 1),
        { type: "relation", id: "ride", meet: "frames", during: spanOf(atMoment("begin"), atMoment("release")), a: onBody("carrier", "tip"), b: onBody("item") },
      ],
    }, (timed) => {
      const holder = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation");
      const item = (start: number, end: number, by: number): IAutoMovieResolvedPieces => ({
        body: 1, holder: by, interval: { start, end }, place: standCurve("place", [0, 0, 1], { start, end }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }), coordinates: [], still: new Float64Array(0),
      });
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, holder: -1, interval: LIFE, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
        coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(0, HALF, 1), coefficients: Float64Array.of(-HALF * rate, rate, 0, 0, 0, 0, 0, 0) }],
        still: Float64Array.of(0),
      }, item(0, HALF, holder), item(HALF, 1, -1)];
      const asked = {
        unit: "throws/release", pieces, solved: [],
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }, { body: 1, root: true, coordinates: new Int32Array(0) }],
      };
      const knot: ISolvedKnot = valueOf(rateSides(timed, asked, valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }))));
      const [arm, load] = knot.before!.bodies;
      near(arm!.rates![0]!, rate, 1e-6, "the bearer comes as it did");
      near(knot.pose.bodies[0]!.rates![0]!, 0, 1e-6, "the bearer stands behind the release");
      const goes: number = -rate * Math.PI / 180;
      near(load!.velocity!.linear.y, goes, 1e-6, "the thing comes with its bearer");
      near(load!.velocity!.angular.x, rate, 1e-6, "the thing turns with its bearer");
      near(knot.pose.bodies[1]!.velocity!.linear.y, goes, 1e-6, "the thing leaves with that speed");
    });
  });

  const base: IAutoMovieStagingStatement = {
    type: "base",
    id: "swing",
    body: "arm",
    during: spanOf(atMoment("begin"), atMoment("end")),
    keys: [
      { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: -30 }] },
      { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: -30 }] },
    ],
    pace: { type: "keyed" },
  };

  const contacts = ([
    ["begin", "half", -0.4, 0.1],
    ["half", "end", 0.1, 0.6],
  ] as const).map(([from, to, start, end]) => holds("shifted", from, to, {
    type: "held", value: { keys: [key(from, start, 1), key(to, end, 1)] },
  }));

  test("a remaining correction carries its rate into and out of the contact", (): void => {
    for (const shifted of contacts) {
      const common = solve([shifted]);
      const corrected = solve([shifted, base]);
      const position = corrected.pose.bodies[0]!.values[0]!;
      assert.ok(Math.abs(position + 30) > 1);
      assert.deepEqual(corrected.pose.bodies[0]!.values, common.pose.bodies[0]!.values);
      assert.deepEqual(ratesOf(corrected), ratesOf(common));
      const jumped = solve([shifted, base], [20, -10]);
      const [left, right] = ratesOf(jumped);
      near(left![0]! - right![0]!, 30, 1e-9, "the authored jump is retained");
      const carried = solve([shifted, keepRoot("arm")], [0, 0], true);
      const free = solve([shifted], [0, 0], true);
      assert.deepEqual(carried.pose, free.pose);
      assert.deepEqual(carried.before ?? carried.pose, free.pose);
    }
  });

  test("a separate base takes its own rate at either end of a displaced contact", (): void => {
    const halves = [["begin", "half"], ["half", "end"]] as const;
    const split = (root: boolean) => halves.map(([from, to]) => {
      const at = atMoment(from);
      return baseOf(
        `swing-${from}`, "arm", spanOf(at, atMoment(to)),
        root ? [] : [{ at, values: [{ of: "h0", axis: "turn", value: -30 }] }],
        root ? { root: { keys: [{ at, place: TRIAL_ORIGIN }] } } : {},
      );
    });
    const rates = [20, -10] as const;
    for (const [held, contact] of contacts.entries()) {
      const free = 1 - held;
      const common = solve([contact], rates);
      const separate = solve([contact, ...split(false), keepRoot("arm")], rates);
      assert.deepEqual(separate.pose.bodies[0]!.values, common.pose.bodies[0]!.values);
      assert.deepEqual(ratesOf(separate)[held], ratesOf(common)[held]);
      assert.equal(ratesOf(separate)[free]![0], rates[free]);
      const rooted = solve([contact, ...split(true), base], [0, 0], true);
      const sides = [rooted.before!, rooted.pose];
      assert.ok(sides[held]!.bodies[0]!.velocity!.linear.x > 0);
      assert.equal(sides[free]!.bodies[0]!.velocity!.linear.x, 0);
      assert.equal(sides[free]!.bodies[0]!.velocity!.angular.y, 0);
    }
  });

  test("an asymmetric contact release into a continuing base resets the free side to the base rate without bending the pose", (): void => {
    const knot: ISolvedKnot = solve([GOES, base], [0, 0]);
    const [before, after] = ratesOf(knot);
    near(before![0]!, speed, exact, "stance side keeps contact velocity");
    near(before![1]!, 0, exact, "stance side keeps second hinge velocity");
    near(after![0]!, 0, exact, "released side follows continuing base rate");
    near(after![1]!, 0, exact, "released side second hinge follows base rate");
    assert.deepEqual(knot.before!.bodies[0]!.values, knot.pose.bodies[0]!.values);
    const rooted = solve([GOES, keepRoot("arm")], [0, 0], true);
    assert.equal(rooted.pose.bodies[0]!.velocity!.linear.x, 0);
    assert.equal(rooted.pose.bodies[0]!.velocity!.angular.y, 0);
    assert.ok(rooted.before!.bodies[0]!.velocity!.linear.x > 0);
  });

  test("a synthetic same-holder basis seam keeps one velocity while a holding-link jump or declared root base still splits sides", (): void => {
    const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const run = (mode: "synthetic" | "bearerJump" | "partialBearerJump" | "unrelatedJointJump" | "rootBase") => {
      const armRig = createReachRig("arm", mode === "unrelatedJointJump" ? ["y", "y"] : ["y"], 1, 0);
      return withTimed({
        ...TRIAL_SETTING,
        id: `same-holder-${mode}`,
        end: atMoment("end"),
        bodies: [
          placeBody("arm", armRig, {}, true),
          placeBody("load", box),
        ],
        statements: [
          momentAt("begin", 0), momentAt("half", HALF), momentAt("end", 1),
          {
            type: "relation", id: "grip", meet: "frames", during: spanOf(atMoment("begin"), atMoment("end")),
            // In unrelatedJointJump, grip attaches to the first moving link (before joint 1), while joint 1 jumps.
            a: onBody("arm", mode === "unrelatedJointJump" ? armRig.links[1]!.id : "tip"), b: onBody("load"),
            hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          },
          ...(mode === "rootBase"
            ? [baseOf("authored", "load", spanOf(atMoment("begin"), atMoment("end")), [], {
                root: { keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] },
              })]
            : []),
        ],
      }, (timed) => {
        const holder = timed.staging.statements.findIndex(({ statement }) => statement.id === "grip");
        const jumpCurve = {
          kind: "scalar" as const, width: 1 as const,
          times: Float64Array.of(0, HALF, 1),
          coefficients: Float64Array.of(-10 * HALF, 10, 0, 0, 0, 0, 0, 0),
        };
        const smoothCurve = lineCurve("scalar", 0, 1, [-10 * HALF], [10 * HALF]);
        const armCoords = mode === "unrelatedJointJump"
          ? [smoothCurve, jumpCurve]
          : [mode === "bearerJump" || mode === "partialBearerJump" ? jumpCurve : smoothCurve];
        const pieces: readonly IAutoMovieResolvedPieces[] = [
          {
            body: 0, holder: -1, interval: LIFE,
            place: standCurve("place", [0, 0, 0], LIFE),
            attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
            coordinates: armCoords,
            still: new Float64Array(armCoords.length),
          },
          {
            body: 1, holder, interval: LIFE,
            // Synthetic holder-relative rate jump on the left vs zero on the right at HALF.
            place: {
              kind: "place", width: 3, times: Float64Array.of(0, HALF, 1),
              coefficients: Float64Array.of(
                -0.2 * HALF, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
                0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
              ),
            },
            attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
            coordinates: [], still: new Float64Array(0),
          },
        ];
        const open = mode === "partialBearerJump"
          ? [{ body: 1, root: true, coordinates: new Int32Array(0) }]
          : [
              { body: 0, root: false, coordinates: Int32Array.of(0) },
              { body: 1, root: true, coordinates: new Int32Array(0) },
            ];
        const asked = { unit: `same-holder/${mode}`, pieces, open, solved: [] };
        const solved = valueOf(solveSecond(timed, { ...asked, second: HALF, stated: () => true }));
        const common = mode === "partialBearerJump"
          ? { ...solved, pose: { bodies: solved.pose.bodies.filter(({ body }) => body === 1) } }
          : solved;
        return valueOf(rateSides(timed, asked, common));
      });
    };

    assert.equal(run("synthetic").before, undefined);
    // Unrelated downstream joint jump keeps arm's joint jump, while the holding link stays smooth so load's synthetic seam stays suppressed.
    const unrelated = run("unrelatedJointJump");
    const loadOn = (pose: typeof unrelated.pose) => pose.bodies.find(({ body }) => body === 1)!.velocity;
    assert.deepEqual(unrelated.before ? loadOn(unrelated.before) : loadOn(unrelated.pose), loadOn(unrelated.pose));
    const bearer = run("bearerJump");
    assert.notEqual(bearer.before, undefined);
    assert.notDeepEqual(loadOn(bearer.before!), loadOn(bearer.pose));
    // Even when bearer is omitted from the partial knot pose, the jumping holding link still splits sides.
    const partial = run("partialBearerJump");
    assert.notEqual(partial.before, undefined);
    assert.notDeepEqual(loadOn(partial.before!), loadOn(partial.pose));
    const rooted = run("rootBase");
    assert.notEqual(rooted.before, undefined);
    assert.notDeepEqual(loadOn(rooted.before!), loadOn(rooted.pose));
  });
});
