import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineMotionFoothold as Foothold,
  AutoMovieEngineQuaternion,
} from "../index";

const angle = Math.PI / 18;
const grade = Math.tan(angle);
const up = { x: 0, y: 1, z: 0 };
const ramp: Foothold.IProps = {
  near: { x: 1, y: -99, z: 2 },
  heading: 90,
  sole: [
    { x: -0.05, y: 0, z: -0.125 },
    { x: 0.05, y: 0, z: -0.125 },
    { x: 0, y: 0, z: 0.125 },
  ],
  ground: {
    height: (x: number): number => x * grade,
    normal: (): IAutoMovieVector3 => ({ x: -grade, y: 1, z: 0 }),
    friction: (): number => 0.1,
  },
  radius: 0,
};

describe("AutoMovieEngineMotionFoothold.find", () => {
  test("aligns sole vertices and heading to the slope and honors a friction override", () => {
    const found = Foothold.find(ramp);
    assert.ok(found.success);
    const foot = found.value;
    const rotate = AutoMovieEngineQuaternion.rotateVector;
    assert.ok(vclose(foot.position, { x: 1, y: grade, z: 2 }));
    assert.ok(
      vclose(rotate(foot.rotation, up), {
        x: -Math.sin(angle),
        y: Math.cos(angle),
        z: 0,
      }),
    );
    assert.ok(
      vclose(rotate(foot.rotation, { x: 0, y: 0, z: 1 }), {
        x: Math.cos(angle),
        y: Math.sin(angle),
        z: 0,
      }),
    );
    assert.equal(foot.gaps.length, ramp.sole.length);
    assert.ok(foot.gaps.every((gap) => nclose(gap, 0)));
    assert.ok(nclose(foot.slope, 10));
    assert.ok(nclose(foot.demand, grade));
    assert.equal(foot.moved, 0);
    assert.equal(foot.slips, true);
    const grip = Foothold.find({ ...ramp, friction: grade + 0.01 });
    assert.ok(grip.success);
    assert.equal(grip.value.slips, false);
  });

  test("admits flat contact at exactly one sole length from an occupied point", () => {
    const found = Foothold.find({
      ...ramp,
      ground: { height: (): number => 4, normal: (): IAutoMovieVector3 => up },
      taken: [{ x: 1, y: -100, z: 2.25 }],
    });
    assert.ok(found.success);
    assert.ok(vclose(found.value.position, { x: 1, y: 4, z: 2 }));
    assert.equal(found.value.demand, 0);
    assert.equal(found.value.slips, false);
  });

  test("reports the first terrain or contact constraint that prevents admission", () => {
    const ground = ramp.ground;
    const cases: readonly [Partial<Foothold.IProps>, Foothold.RefusalKind, string][] = [
      [{ sole: [] }, "sole", "sole"],
      [{ radius: -0.1 }, "radius", "radius"],
      [{ ground: { ...ground, sample: () => ({ height: grade, normal: null }) } }, "normal", "near"],
      [{ ground: { ...ground, normal: () => ({ x: 1, y: 0, z: 0 }) } }, "normal", "near"],
      [{ ground: { ...ground, height: (x) => (x > 1.1 ? 1e9 : x * grade) } }, "gap", "near"],
      [{ slope: 9 }, "slope", "near"],
      [{ slope: 9, radius: 0.1 }, "search", "radius"],
      [{ taken: [{ x: 1, y: 500, z: 2.2 }] }, "taken", "near"],
      [{ ground: { ...ground, height: (x) => x * grade - (x > 1.1 ? 0.01 : 0) } }, "gap", "near"],
      [{ ground: { ...ground, height: (x) => x * grade + (x > 1.1 ? 0.01 : 0) } }, "gap", "near"],
    ];
    for (const [patch, type, axis] of cases) {
      const result = Foothold.find({ ...ramp, ...patch });
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, axis);
    }
  });
});

const gravity = 9.80665;
const starting: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
const normal: IAutoMovieVector3 = { x: -0.6, y: 0.8, z: 0 };
const slide: Foothold.ISlide = {
  foothold: {
    position: starting,
    rotation: { x: 0, y: 0, z: Math.sqrt(0.1), w: Math.sqrt(0.9) },
    normal,
    slope: (Math.asin(0.6) * 180) / Math.PI,
    gaps: [0, 0, 0],
    moved: 0,
    demand: 0.75,
    slips: true,
  },
  friction: 0.25,
  velocity: { x: 0, y: 0, z: 0 },
  duration: 0.5,
};

describe("AutoMovieEngineMotionFoothold.prepareSlide", () => {
  test("reads downhill displacement in either order and clamps beyond the slide", () => {
    const result = Foothold.prepareSlide(slide);
    assert.ok(result.success);
    // The 3-4-5 grade yields 0.6g minus 0.25 × 0.8g.
    for (const [time, elapsed] of [[1, 0.5], [-0.1, 0], [0.25, 0.25], [0.5, 0.5], [0.25, 0.25]] as const) {
      assert.ok(vclose(result.value(time), along(-0.2 * gravity * elapsed ** 2)));
    }
  });

  test("holds at the uphill stop after friction arrests the slide", () => {
    const result = Foothold.prepareSlide({
      ...slide,
      friction: 1,
      velocity: { x: 1.6, y: 1.2, z: 0 },
    });
    assert.ok(result.success);
    const braking = 1.4 * gravity;
    assert.ok(vclose(result.value(0.1), along(0.2 - 0.5 * braking * 0.1 ** 2)));
    const stop = along(2 / braking);
    assert.ok(vclose(result.value(0.25), stop));
    assert.ok(vclose(result.value(1), stop));
  });

  test("holds a planted foothold and refuses inadmissible slide requests", () => {
    const held = Foothold.prepareSlide({ ...slide, foothold: { ...slide.foothold, slips: false } });
    assert.ok(held.success);
    assert.ok(vclose(held.value(1), starting));
    for (const [props, type] of [
      [{ ...slide, velocity: normal }, "leaving"],
      [{ ...slide, friction: -0.1 }, "surface"],
      [{ ...slide, duration: 0 }, "duration"],
    ] as const) {
      const result = Foothold.prepareSlide(props);
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});

function along(distance: number): IAutoMovieVector3 {
  return { x: 0.8 * distance, y: 2 + 0.6 * distance, z: 0 };
}
