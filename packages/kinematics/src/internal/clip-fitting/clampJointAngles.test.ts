import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigRange, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClipMotion } from "./IClipMotion";
import { clampJointAngles } from "./clampJointAngles";
import { solveJointAngles } from "./solveJointAngles";
import { turnAbout } from "./turnAbout";
import { turnClipJoint } from "./turnClipJoint";

describe("The angles of a joint inside its ranges", (): void => {
  let state: number = 41;
  const draw = (): number => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const direction = (): IAutoMovieVector3 => AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.5, draw() - 0.5));
  const joint = (axes: readonly IAutoMovieVector3[], ball: boolean): IClipMotion => ({
    link: 1, frame: { position: AutoMovieGeometryVector3.create(0, 0, 0), rotation: AutoMovieGeometryQuaternion.identity() }, ball, slides: [],
    turns: axes.map((axis, coordinate) => ({ coordinate, axis, spare: false })),
  });

  test("no other value of a coordinate that is left free comes nearer, and what fits is not touched", (): void => {
    let cuts: number = 0;
    let fits: number = 0;
    for (let run: number = 0; run < 300; ++run) {
      const motion: IClipMotion = joint(Array.from({ length: 1 + (run % 3) }, direction), false);
      const ranges: readonly IAutoMovieRigRange[] = motion.turns.map(() => ({ least: -20 - 130 * draw(), most: 20 + 130 * draw() }));
      const wanted: IAutoMovieQuaternion = turnAbout(direction(), 2 * Math.PI * draw());
      const none: readonly boolean[] = motion.turns.map(() => false);
      const free: readonly number[] = solveJointAngles(motion, wanted, none, motion.turns.map(() => 0))[0]!.angles
        .map((angle) => angle - 360 * Math.round(angle / 360));
      const { angles, cut } = clampJointAngles(motion, wanted, none, free, (index) => ranges[index]!);
      const missing = (values: readonly number[]): number => AutoMovieGeometryQuaternion.angle(turnClipJoint(motion, values), wanted);

      const inside = (values: readonly number[]): boolean => values.every((value, index) => value >= ranges[index]!.least && value <= ranges[index]!.most);
      assert.ok(inside(angles));
      if (inside(free)) {
        ++fits;
        assert.deepEqual([angles, cut], [free, free.map(() => 0)]);
        continue;
      }
      ++cuts;
      assert.ok(cut.some((degrees) => degrees > 0));
      angles.forEach((angle, index) => {
        const { least, most } = ranges[index]!;
        if (Math.min(angle - least, most - angle) < 1e-6) return;
        for (let other: number = 0; other < 360; other += 5)
          assert.ok(missing(angles.map((value, order) => (order === index ? other : value))) > missing(angles) - 1e-6);
      });
    }
    assert.ok(cuts > 50 && fits > 50);
  });

  test("a ball shortens its swing along itself onto its border and stops its twist at its bound", (): void => {
    const motion: IClipMotion = joint([AutoMovieGeometryVector3.create(1, 0, 0), AutoMovieGeometryVector3.create(0, 0, -1), AutoMovieGeometryVector3.create(0, -1, 0)], true);
    const bounds: readonly number[] = [60, 30, 45];
    const range = (index: number): IAutoMovieRigRange => ({ least: -bounds[index]!, most: bounds[index]! });
    const bring = (asked: readonly number[]) => clampJointAngles(motion, turnClipJoint(motion, asked), [false, false, false], asked, range);

    const { angles, cut } = bring([80, 20, -70]);
    // The border is the ellipse of both bounds.
    const length: number = AutoMovieGeometryMath.hypot(80 / 60, 20 / 30);
    [80 / length, 20 / length, -45].forEach((value, index) => assert.ok(Math.abs(angles[index]! - value) < 1e-9));
    [80 - 80 / length, 20 - 20 / length, 25].forEach((value, index) => assert.ok(Math.abs(cut[index]! - value) < 1e-9));
    assert.deepEqual(bring([30, -10, 40]), { angles: [30, -10, 40], cut: [0, 0, 0] });
  });

  test("tilted ball border clips along ray to box without 53-step bisection", (): void => {
    const pole = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(0.7, 0.7, 0));
    const from = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(-0.7, 0.7, 0));
    // Uniform 40-degree cone around tilted pole; holdSwing pulls a clamped candidate outside bounds.x.
    const rawRows = [
      { at: 0, most: 40 },
      { at: 90, most: 40 },
      { at: 180, most: 40 },
      { at: 270, most: 40 },
    ];
    let borderReads: number = 0;
    const rows = new Proxy(rawRows, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++borderReads;
        return Reflect.get(target, key, target);
      },
    });
    const motion: IClipMotion = {
      link: 1,
      frame: { position: AutoMovieGeometryVector3.create(0, 0, 0), rotation: AutoMovieGeometryQuaternion.identity() },
      ball: true,
      slides: [],
      turns: [
        { coordinate: 0, axis: AutoMovieGeometryVector3.create(1, 0, 0), spare: false },
        { coordinate: 1, axis: AutoMovieGeometryVector3.create(0, 0, -1), spare: false },
        { coordinate: 2, axis: AutoMovieGeometryVector3.create(0, -1, 0), spare: false },
      ],
      limits: {
        type: "ball",
        axis: AutoMovieGeometryVector3.create(0, 1, 0),
        side: AutoMovieGeometryVector3.create(1, 0, 0),
        x: { range: { least: -20, most: 10 }, rest: 0 },
        y: { range: { least: -10, most: 60 }, rest: 45 },
        twist: { range: { least: -45, most: 45 }, rest: 0 },
        border: { pole, from, rows },
      },
    };
    const range = (index: number): IAutoMovieRigRange =>
      index === 0 ? { least: -20, most: 10 } : index === 1 ? { least: -10, most: 60 } : { least: -45, most: 45 };
    const asked: readonly number[] = [10, -10, 0];
    const { angles } = clampJointAngles(
      motion,
      turnClipJoint(motion, asked),
      [false, false, false],
      asked,
      range,
      0.1,
    );
    assert.ok(angles[0]! >= -20 && angles[0]! <= 10, `x out of box: ${angles[0]}`);
    assert.ok(angles[1]! >= -10 && angles[1]! <= 60, `y out of box: ${angles[1]}`);
    // holdSwing + ray-box check + safeguarded Newton at 0.1 deg tolerance take <= 6 border queries (<= 120 row reads);
    // unconditional 53-step bisection takes 54 queries (> 700 row reads).
    assert.ok(borderReads <= 120, `expected <= 120 border row reads, got ${borderReads}`);
  });
});
