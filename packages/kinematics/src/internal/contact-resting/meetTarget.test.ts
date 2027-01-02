import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import type { IFreeContact } from "../schedule-setting/IFreeContact";
import { listFree } from "../schedule-setting/listFree";
import { openContact } from "../schedule-setting/openContact";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { limitGoer } from "../way-playing/limitGoer";
import { meetTarget } from "./meetTarget";

/** The box goes to the cart, and covers so many metres in a second. */
const chases = (speed: number, most?: number): readonly IAutoMovieStagingStatement[] => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("met"), onBody("box"), { x: 0, y: 0, z: 0 });
  assert.ok(goal.aim.type === "frame");
  return [
    {
      type: "instant", id: "met",
      bounds: [{
        after: atMoment("begin"), least: 0.01, ...(most === undefined ? {} : { most }),
        prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: speed, seconds: 1, power: 1 },
      }],
    },
    { ...goal, aim: { ...goal.aim, in: onBody("cart") } },
  ];
};

/** What the box asks for, with the place of the cart at a second. */
const ask = <Value>(
  statements: readonly IAutoMovieStagingStatement[],
  work: (answer: ReturnType<typeof meetTarget>, cartAt: (second: number) => number, contact: IFreeContact, timed: ITimed) => Value,
): Value =>
  withTimed(createDrive(statements), (timed) => {
    const laid = layBase(timed);
    assert.ok(laid.success);
    const contact: IFreeContact = openContact(timed, timed.staging.statements.length - 1);
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
    const cartAt = (second: number): number => {
      const placed = frameMotion(timed, laid.value.pieces, [timed.staging.statements.at(-1)!.frames[0]!], second, "left");
      assert.ok(placed.success);
      return placed.value[0]!.at.position.z;
    };
    return work(meetTarget(timed, laid.value, step, contact, []), cartAt, contact, timed);
  });

describe("A contact at a second that nobody states", (): void => {
  test("two equal keys ask for the same meeting as the number itself", () => {
    const statements = chases(3);
    const goal = statements[1]!;
    assert.ok(goal.type === "goal" && goal.aim.type === "frame");
    const x = { type: "held" as const, value: { keys: [
      { at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: 0 },
    ] } };
    const keyed = { ...goal, aim: { ...goal.aim, hold: { ...goal.aim.hold, x } } };
    const constant = ask(statements, (answer) => answer);
    assert.ok(constant.success && constant.value !== null && constant.value.bound.least > 0);
    assert.deepEqual(ask([statements[0]!, keyed], (answer) => answer), constant);
  });

  test("a moving keyed hold and a constant keyed miss keep their own branches and findings", () => {
    const statements = chases(3);
    const goal = statements[1]!;
    assert.ok(goal.type === "goal" && goal.aim.type === "frame");
    const moving = {
      type: "held" as const,
      value: { keys: [
        { at: atMoment("begin"), value: 0, rate: 0.25 }, { at: atMoment("end"), value: 1, rate: 0.25 },
      ] },
    };
    const movingAnswer = ask(
      [statements[0]!, { ...goal, aim: { ...goal.aim, hold: { ...goal.aim.hold, x: moving } } }],
      (answer, cartAt) => {
        assert.ok(answer.success && answer.value !== null);
        const least = answer.value.bound.least;
        // Independent root: box speed 3 m/s covers the distance to the moving cart target.
        let low = 0;
        let high = 4;
        for (let i = 0; i < 60; ++i) {
          const mid = (low + high) / 2;
          const offset = mid / 4;
          if (3 * mid < AutoMovieGeometryMath.hypot(1 - offset, cartAt(mid))) low = mid;
          else high = mid;
        }
        near(3 * least, AutoMovieGeometryMath.hypot(1 - least / 4, cartAt(least)), 0.01, "moving keyed way");
        assert.ok(Math.abs(least - high) <= 1e-2, `least ${least} vs root ${high}`);
        assert.ok(3 * (least - 0.05) < AutoMovieGeometryMath.hypot(1 - (least - 0.05) / 4, cartAt(least - 0.05)));
        return answer;
      },
    );
    assert.ok(movingAnswer.success && movingAnswer.value !== null);
    const split = {
      type: "held" as const,
      value: { keys: [
        { at: atMoment("begin"), value: 0, rate: 0.25 },
        { at: atMoment("half"), value: 0.5, rate: 0.25 },
        { at: atMoment("end"), value: 1, rate: 0.25 },
      ] },
    };
    const splitAnswer = ask(
      [statements[0]!, { ...goal, aim: { ...goal.aim, hold: { ...goal.aim.hold, x: split } } }],
      (answer) => answer,
    );
    assert.ok(splitAnswer.success && splitAnswer.value !== null);
    assert.ok(Math.abs(splitAnswer.value.bound.least - movingAnswer.value.bound.least) <= 1e-9);

    // Without rates the endpoints stand still. A midpoint has the mean
    // slope of the adjacent chords, so the first half is a different cubic.
    for (const middle of [false, true]) {
      const x = { type: "held" as const, value: { keys: [
        { at: atMoment("begin"), value: 0 },
        ...(middle ? [{ at: atMoment("half"), value: 0.5 }] : []),
        { at: atMoment("end"), value: 1 },
      ] } };
      ask([statements[0]!, { ...goal, aim: { ...goal.aim, hold: { ...goal.aim.hold, x } } }], (answer, cartAt) => {
        assert.ok(answer.success && answer.value !== null);
        const distance = (second: number) => {
          const u = second / (middle ? 2 : 4);
          const offset = middle ? u * u * (1 - u / 2) : u * u * (3 - 2 * u);
          return AutoMovieGeometryMath.hypot(1 - offset, cartAt(second));
        };
        let low = 0;
        let high = 2;
        assert.ok(3 * high >= distance(high));
        for (let i = 0; i < 60; ++i) {
          const mid = (low + high) / 2;
          if (3 * mid < distance(mid)) low = mid;
          else high = mid;
        }
        const least = answer.value.bound.least;
        assert.ok(least > 0.05 && least <= 2);
        near(3 * least, distance(least), 0.01, "moving keyed way with inferred rates");
        assert.ok(Math.abs(least - high) <= 1e-2);
        assert.ok(3 * (least - 0.05) < distance(least - 0.05));
      });
    }

    const slow = chases(0.1);
    const slowGoal = slow[1]!;
    assert.ok(slowGoal.type === "goal" && slowGoal.aim.type === "frame");
    const constant = {
      type: "held" as const,
      value: { keys: [
        { at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: 0 },
      ] },
    };
    const keyedMiss = ask([slow[0]!, { ...slowGoal, aim: { ...slowGoal.aim, hold: { ...slowGoal.aim.hold, x: constant } } }], (answer) => answer);
    assert.ok(!keyedMiss.success);
    assert.ok(keyedMiss.errors.some(({ kind }) => kind === "undecided"));
    assert.ok(keyedMiss.value !== null);
    const numericMiss = ask(chases(0.1), (answer) => answer);
    assert.ok(!numericMiss.success);
    assert.ok(numericMiss.errors.some(({ kind }) => kind === "missed"));
  });

  test("it comes when the way in the wanted time is as long as the way to where the target is then", (): void => {
    ask(chases(3), (answer, cartAt) => {
      assert.ok(answer.success && answer.value !== null);
      const { least } = answer.value.bound;
      // The box stands 1 m beside the way of the cart.
      near(3 * least, AutoMovieGeometryMath.hypot(1, cartAt(least)), 0.01, "the way of the box");
      assert.ok(3 * (least - 0.05) < AutoMovieGeometryMath.hypot(1, cartAt(least - 0.05)));
    });
  });

  test("the bound names the leaving, the contact and who goes", (): void => {
    ask(chases(3), (answer, _, { open, statement }) => {
      const { bound, statement: asker } = answer.value!;
      assert.deepEqual([bound.from, bound.to, bound.most, asker], [open.from, open.moment, Infinity, statement]);
      assert.equal(bound.limit, null);
    });
  });

  test("a bound that a round has found is kept", (): void => {
    withTimed(createDrive(chases(3)), (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const contact = openContact(timed, timed.staging.statements.length - 1);
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const later = { from: contact.open.from, to: contact.open.moment, least: 2.5, most: Infinity, prefers: null, statement: null, limit: null };
      const answer = meetTarget(timed, laid.value, step, contact, [{ bound: later, statement: -1 }]);
      assert.ok((answer.value?.bound.least ?? 0) >= 2.5);
    });
  });

  test("a target that is never reached is told, and the box goes on to it", (): void => {
    ask(chases(0.1), (answer) => {
      assert.ok(!answer.success && answer.value !== null);
      assert.deepEqual(answer.errors.map(({ kind, segments }) => [kind, segments]), [["missed", ["statements", 5]]]);
      // The search returns its closest attempt during the four-second drive.
      assert.ok(answer.value.bound.least >= 0 && answer.value.bound.least <= 4);
    });
  });

  test("the last arrival is the first stated moment behind its greatest time", (): void => {
    const secondOf = (most?: number): number => ask(chases(3, most), (_, __, { open }, { schedule }) => schedule.seconds[open.to]!);
    assert.deepEqual([secondOf(), secondOf(1.5)], [4, 2]);
  });
});

describe("How fast joints move a frame at most", (): void => {
  /** An arm of hinges a metre apart, with one greatest speed and acceleration. */
  const limited = (hinges: number, speed: number | null): IAutoMovieRig => {
    const rig: IAutoMovieRig = createReachRig("arm", Array.from({ length: hinges }, () => "y" as const), 1, 0);
    return {
      ...rig,
      joints: rig.joints!.map((joint) =>
        joint.motion.type !== "axes"
          ? joint
          : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => (speed === null ? axis : { ...axis, speed, acceleration: 2 * speed })) } },
      ),
    };
  };
  const bound = (hinges: number, speed: number | null) => {
    const drive = createDrive([]);
    return withTimed({ ...drive, bodies: [...drive.bodies, placeBody("arm", limited(hinges, speed), {}, true)] }, (timed) => {
      const body: number = timed.staging.bodies.length - 1;
      const { rig } = timed.staging.bodies[body]!;
      const answer = limitGoer(timed, body, { type: "fixed", body, link: rig.links.length - 1, site: -1, transform: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, [
        { body, root: false, coordinates: Int32Array.from(rig.coordinates.keys()) },
      ]);
      assert.ok(answer.success);
      return answer.value;
    });
  };

  test("one hinge moves it on its circle, and of two each counts with its greatest distance", (): void => {
    const one = bound(1, 90);
    near(one.speed!, Math.PI / 2, 1e-3, "a quarter of a turn at 1 m each second");
    near(one.acceleration!, Math.PI, 1e-3, "twice of it");
    const two = bound(2, 90);
    near(two.speed!, 1.5 * Math.PI, 1e-3, "the same at 2 m and at 1 m");
    assert.equal(two.acceleration, null);
    assert.ok(two.limit?.type === "limit" && two.limit.part.startsWith("h0"));
  });

  test("a hinge without a greatest speed bounds nothing", (): void => {
    assert.deepEqual(bound(2, null), { speed: null, acceleration: null, limit: null });
  });
});

test("a stated elapsed time still governs a meeting when its departure clock floats", (): void => {
  const check = (anchored: boolean, duration: number | null, alias: boolean) => {
    const goal = goalOnPlace("finish", atMoment("met"), onBody("box"), { x: 0, y: 0, z: 0 });
    assert.ok(goal.aim.type === "frame");
    const statements: IAutoMovieStagingStatement[] = [
      { type: "instant", id: "ready", bounds: [
        { after: atMoment("begin"), least: 0.5, ...(anchored ? { most: 0.5 } : {}) },
      ] },
      { type: "instant", id: "arrival", bounds: [
        { after: atMoment("ready"), least: 0, ...(duration === null ? {} : { prefers: duration }) },
      ] },
      { type: "instant", id: "met", bounds: [
        { after: atMoment("arrival"), least: 0, most: 0 },
      ] },
      {
        ...goal,
        when: { type: "moment", at: atMoment(alias ? "met" : "arrival") },
        approach: { from: atMoment("ready") },
        aim: { ...goal.aim, in: onBody("cart") },
      },
    ];
    return withTimed(createDrive(statements), (timed) => {
      const index = timed.staging.statements.length - 1;
      const contact = openContact(timed, index);
      const { from, moment } = contact.open;
      const free = listFree(timed.staging);
      const { seconds } = timed.schedule;
      const dispatched = timed.open.some(({ statement }) => statement === index);
      const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const base = layBase(timed);
      assert.ok(base.success);
      const answer = dispatched ? meetTarget(timed, base.value, step, contact, []) : null;
      return {
        anchored, duration, alias, dispatched,
        start: seconds[from], elapsed: seconds[moment]! - seconds[from]!,
        floating: free.has(from), contactFree: free.has(moment),
        least: answer?.value?.bound.least,
        errors: answer === null || answer.success ? [] : answer.errors.map(({ reason }) => reason),
      };
    });
  };
  const observations = [false, true].flatMap((alias) => [
    check(true, 1, alias), check(false, 1, alias), check(false, 1.5, alias), check(false, null, alias),
  ]);
  const details = JSON.stringify(observations);
  for (const { anchored, duration, floating, elapsed, errors } of observations) {
    assert.equal(floating, !anchored, details);
    if (duration === null)
      assert.ok(errors.some((reason) => reason.includes("Without any limit")), details);
    else {
      assert.equal(elapsed, duration, details);
      assert.deepEqual(errors, [], details);
    }
  }
});


test("the search reads a still target once beyond the opening and follows a moving target", () => {
  for (const moving of [false, true]) {
    const drive = createDrive(chases(3));
    const statements = drive.statements.filter((one) => moving || one.id !== "drives");
    withTimed({ ...drive, statements }, (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const contact = openContact(timed, timed.staging.statements.length - 1);
      const step = timed.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const cart = timed.staging.bodies.findIndex(({ id }) => id === "cart");
      let frames = 0;
      const answer = meetTarget({ ...timed, passes: {
        ...timed.passes,
        placeFrames: (props) => {
          const [frame] = props.frames;
          if (props.frames.length === 1 && frame?.type === "fixed" && frame.body === cart) ++frames;
          return timed.passes.placeFrames(props);
        },
      } }, laid.value, step, contact, []);
      assert.ok(answer.success && answer.value !== null);
      if (moving) {
        assert.ok(frames > 2);
        assert.ok(answer.value.bound.least > 1 / 3);
      } else {
        // A single target read at the beginning is distinct from the one shared thereafter.
        assert.equal(frames, 2);
        near(answer.value.bound.least, 1 / 3, timed.staging.staging.tolerance.time, "one metre at 3 m/s");
      }
    });
  }
});

test("meetTarget certifies unreachable cubic moving targets in O(1) reads and reports undecided when uncertified", () => {
  // Certified unreachable moving cart across N=4s and 2N=8s: cart moves along Z at x=0 while box
  // starts at x=1 with speed 0.1 m/s (max cover <= 0.8 m < 1.0 m). Cubic enclosure certifies missed
  // in O(1) cart frame reads independent of duration while preserving non-null fallback bound.
  for (const duration of [4, 8]) {
    const drive = createDrive(chases(0.1));
    const extended = {
      ...drive,
      statements: drive.statements.map((stmt) =>
        stmt.type === "instant" && stmt.id === "end"
          ? { ...stmt, bounds: [{ after: atMoment("begin"), least: duration, most: duration }] }
          : stmt,
      ),
    };
    withTimed(extended, (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const contact = openContact(timed, timed.staging.statements.length - 1);
      const step = timed.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const cart = timed.staging.bodies.findIndex(({ id }) => id === "cart");
      let cartReads = 0;
      const answer = meetTarget({
        ...timed,
        passes: {
          ...timed.passes,
          placeFrames: (props) => {
            const [frame] = props.frames;
            if (props.frames.length === 1 && frame?.type === "fixed" && frame.body === cart) ++cartReads;
            return timed.passes.placeFrames(props);
          },
        },
      }, laid.value, step, contact, []);
      assert.equal(answer.success, false);
      assert.ok(answer.value !== null, "certified miss must retain fallback bound");
      assert.equal(answer.errors[0]?.kind, "missed");
      assert.ok(cartReads <= 4, `expected O(1) <= 4 cart reads over ${duration}s, got ${cartReads}`);
    });
  }

  // Positive control for undecided: keyed offset on a moving target cannot be certified by root enclosure alone,
  // so an unreachable keyed moving target reports undecided while keeping nearest fallback bound.
  const baseStatements = chases(0.1);
  const goal = baseStatements[1]!;
  assert.ok(goal.type === "goal" && goal.aim.type === "frame");
  const keyedGoal = {
    ...goal,
    aim: {
      ...goal.aim,
      hold: {
        ...goal.aim.hold,
        x: { type: "held" as const, value: { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: 0 }] } },
      },
    },
  };
  ask([baseStatements[0]!, keyedGoal], (answer) => {
    assert.equal(answer.success, false);
    assert.ok(answer.value !== null, "undecided moving target must retain fallback bound");
    assert.equal(answer.errors[0]?.kind, "undecided");
    assert.ok(answer.errors.every(({ kind }) => kind !== "missed"));
    assert.ok(answer.value.bound.least >= 0 && answer.value.bound.least <= 4);
  });
});
