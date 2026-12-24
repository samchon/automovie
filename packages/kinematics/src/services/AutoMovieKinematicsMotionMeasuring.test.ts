import type {
  IAutoMovieMeasured,
  IAutoMovieMotionInterval,
  IAutoMovieRig,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { askBoom } from "../internal/test/askBoom";
import { playStated } from "../internal/test/playStated";
import { writeBoom } from "../internal/test/writeBoom";
import { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

describe("A measure of a motion", (): void => {
  const angle: IAutoMovieStagingMeasure = { type: "coordinate", coordinate: { body: "excavator", of: "boom" } };
  const measure = (measured: IAutoMovieStagingMeasure, interval: IAutoMovieMotionInterval, question: AutoMovieKinematicsMotionMeasuring.IQuestion | null = null): IAutoMovieMeasured => {
    const { staging, schedule, motion } = writeBoom(30);
    return acceptStaged(AutoMovieKinematicsMotionMeasuring.measure({
      staging, schedule, motion, interval, question, measure: 0, side: "right", resolution: 0.1,
      statement: askBoom(staging, { type: "within", measure: measured, within: { most: 0 }, tolerance: 0.1 }),
    }));
  };

  test("the highest value between two knots is inside the bounds", (): void => {
    const { unit, spans } = measure(angle, { start: 0, end: 6 });
    assert.equal(unit, "deg");
    const known = spans.filter((span) => span.type === "known");
    assert.equal(known.length, spans.length);
    const most: number = Math.max(...known.map((span) => span.most));
    assert.ok(most >= 30 && most <= 30.1);
    spans.forEach((span, index) => assert.equal(span.interval.start, spans[index - 1]?.interval.end ?? 0));
    assert.equal(spans.at(-1)?.interval.end, 6);
  });

  test("a question ends where its answer is known", (): void => {
    const all: number = measure(angle, { start: 0, end: 6 }).spans.length;
    const asked: number = measure(angle, { start: 0, end: 6 }, { within: { most: 90 }, tolerance: 0 }).spans.length;
    assert.ok(asked <= all && asked === 1);
  });

  test("one instant has one value, and so has its rate", (): void => {
    const [value] = measure(angle, { start: 2, end: 2 }).spans;
    assert.ok(value?.type === "known" && Math.abs(value.first - (-20 + 200 / 3 - 200 / 9)) < 1e-9);
    const [rate] = measure({ type: "rate", of: angle }, { start: 0, end: 0 }).spans;
    assert.ok(rate?.type === "known" && Math.abs(rate.first - 100 / 3) < 1e-9);
  });

  /** An axle that carries a round wheel, whose axis runs along `+Z` of the world and along `+X` of its site. */
  const wheel = (kind: "cylinder" | "sphere", radius: number): IAutoMovieRig => {
    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const [origin, half]: readonly [{ readonly x: number; readonly y: number; readonly z: number }, number] = [{ x: 0, y: 0, z: 0 }, Math.SQRT1_2];
    const common = { id: "tyre", material: "rubber", radius, transform: { position: origin, rotation: { x: half, y: 0, z: 0, w: half } } } as const;
    return {
      type: "rig", id: "cart", location: { file: "wheels.ts", line: 1, column: 1 }, materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "axle", mass: null, solids: [] }, { id: "wheel", mass: null, solids: [kind === "sphere" ? { ...common, kind } : { ...common, kind, halfLength: 0.05 }] }],
      joints: [{
        id: "hub", parent: "axle", child: "wheel", frame: { position: origin, rotation: still },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      }],
      sites: [{ id: "tread", on: { type: "link", id: "wheel", frame: { position: origin, rotation: { x: 0, y: -half, z: 0, w: half } } }, surface: { type: "solid", solid: "tyre" }, rolls: { x: 1, y: 0, z: 0 } }],
    };
  };
  /**
   * Play the wheel over the ground for 2 seconds.
   *
   * @param way Factors of the powers of time in the way of its axle along `+X`, metres.
   * @param rolled The same for the way that its turn alone would give.
   * @param first Whether it is the first side of the relation.
   */
  const drive = (kind: "cylinder" | "sphere", radius: number, way: readonly number[], rolled: readonly number[], first: boolean) => {
    const [ground, tread] = [{ type: "body", body: "ground", frame: "top" }, { type: "body", body: "cart", frame: "tread" }] as const;
    const { staging, schedule, motion, numberOf } = playStated({
      end: 2,
      bodies: [
        { id: "ground", rig: GROUND_RIG, fixed: true },
        { id: "cart", rig: wheel(kind, radius), place: [way, radius, 0], values: { hub: rolled.map((one) => (-one / radius) * (180 / Math.PI)) } },
      ],
      statements: [{
        type: "relation", id: "rolls", location: { file: "wheels.ts", line: 2, column: 1 }, meet: "surfaces",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: first ? tread : ground, b: first ? ground : tread,
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      }],
    });
    const common = { staging, schedule, motion, question: null, side: "left", resolution: 1e-4 } as const;
    const slip = askBoom(staging, { type: "within", measure: { type: "slip", relation: "rolls" }, within: { most: 0 }, tolerance: 0.001 });
    const along = (measure: "x" | "y" | "z", interval: IAutoMovieMotionInterval) =>
      acceptStaged(AutoMovieKinematicsMotionMeasuring.measure({ ...common, interval, statement: numberOf("rolls"), measure })).spans;
    return {
      along,
      slid: (second: number): number => {
        const [span] = acceptStaged(AutoMovieKinematicsMotionMeasuring.measure({ ...common, interval: { start: second, end: second }, statement: slip, measure: 0 })).spans;
        return span?.type === "known" ? span.last : NaN;
      },
      at: (measure: "x" | "z", second: number): number => {
        const [span] = along(measure, { start: second, end: second });
        return span?.type === "known" ? span.last : NaN;
      },
    };
  };

  test("a wheel that rolls does not slip, however its speed changes and on whichever side it stands", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) for (const radius of [0.01, 0.25, 2])
      for (const way of [[0, 1], [0, 0, 0.75, -0.25], [0, -2, 0.5, 0.3]]) {
        const { slid, at } = drive(kind, radius, way, way, first);
        for (const second of [0.7, 2]) for (const value of [slid(second), at("x", second), at("z", second)]) assert.ok(Math.abs(value) < 1e-6, `${kind} ${radius} ${value}`);
      }
  });

  test("a wheel slips by what its axle goes beyond its turn", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) {
      // It turns by 1.2 metres in 2 seconds, and its axle goes twice as far.
      const behind = drive(kind, 0.3, [0, 1.2], [0, 0.6], false);
      assert.ok(Math.abs(behind.slid(2) - 1.2) < 1e-4 && Math.abs(behind.at("x", 2) - 1.2) < 1e-4 && Math.abs(behind.at("z", 2)) < 1e-9);
      // Seen from the wheel, x runs along its own axis and the ground passes along z.
      const before = drive(kind, 0.3, [0, 1.2], [0, 0.6], true);
      assert.ok(Math.abs(before.slid(2) - 1.2) < 1e-4 && Math.abs(before.at("z", 2) + 1.2) < 1e-4 && Math.abs(before.at("x", 2)) < 1e-9);
      // One that spins on the spot goes nowhere and slips by its rim.
      const spun = drive(kind, 0.3, [0], [0, 0.6], false);
      assert.ok(Math.abs(spun.slid(2) - 1.2) < 1e-4 && Math.abs(spun.at("x", 2) + 1.2) < 1e-4);
      // It slides to and fro: the whole way adds up, and the sum along x returns.
      const back = drive(kind, 0.3, [0, 0.6, -0.3], [0], false);
      assert.ok(Math.abs(back.slid(2) - 0.6) < 1e-3 && Math.abs(back.at("x", 2)) < 1e-4);
    }
  });

  test("a wheel that rolls stays on the ground at every second", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) {
      const spans = drive(kind, 0.25, [0, 1], [0, 1], false).along("y", { start: 0, end: 2 });
      assert.ok(spans.length > 0 && spans.every((span) => span.type === "known" && span.by === "proof" && span.least > -1e-3 && span.most < 1e-3));
    }
  });

  test("what the rig does not state is unknown and not 0", (): void => {
    const { spans } = measure({ type: "effort", coordinate: { body: "excavator", of: "slew" } }, { start: 0, end: 6 });
    assert.ok(spans.length > 0 && spans.every((span) => span.type === "unknown" && span.missing.length > 0));
  });
});
