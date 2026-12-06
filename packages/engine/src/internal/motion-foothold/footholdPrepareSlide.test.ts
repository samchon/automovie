import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionFoothold as Foothold } from "../../motion/AutoMovieEngineMotionFoothold";
import { footholdPrepareSlide } from "./footholdPrepareSlide";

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

describe("footholdPrepareSlide > incline", () => {
  test("reads downhill displacement in either order and clamps beyond the slide", () => {
    const result = footholdPrepareSlide(slide);
    assert.ok(result.success);
    // The 3-4-5 grade yields 0.6g minus 0.25 × 0.8g.
    for (const [time, elapsed] of [[1, 0.5], [-0.1, 0], [0.25, 0.25], [0.5, 0.5], [0.25, 0.25]] as const) {
      assert.ok(vclose(result.value(time), along(-0.2 * gravity * elapsed ** 2)));
    }
  });

  test("holds at the uphill stop after friction arrests the slide", () => {
    const result = footholdPrepareSlide({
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
    const held = footholdPrepareSlide({ ...slide, foothold: { ...slide.foothold, slips: false } });
    assert.ok(held.success);
    assert.ok(vclose(held.value(1), starting));
    for (const [props, type] of [
      [{ ...slide, velocity: normal }, "leaving"],
      [{ ...slide, friction: -0.1 }, "surface"],
      [{ ...slide, duration: 0 }, "duration"],
    ] as const) {
      const result = footholdPrepareSlide(props);
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});

function along(distance: number): IAutoMovieVector3 {
  return { x: 0.8 * distance, y: 2 + 0.6 * distance, z: 0 };
}
