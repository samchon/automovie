import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionFoothold as Foothold } from "../../motion/AutoMovieEngineMotionFoothold";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { footholdFind } from "./footholdFind";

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

describe("footholdFind > ramp", () => {
  test("aligns sole vertices and heading to the slope and honors a friction override", () => {
    const found = footholdFind(ramp);
    assert.ok(found.success);
    const foot = found.value;
    const rotate = rotateVector;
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
    const grip = footholdFind({ ...ramp, friction: grade + 0.01 });
    assert.ok(grip.success);
    assert.equal(grip.value.slips, false);
  });

  test("admits flat contact at exactly one sole length from an occupied point", () => {
    const found = footholdFind({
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
      const result = footholdFind({ ...ramp, ...patch });
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, axis);
    }
  });
});

const sole: IAutoMovieVector3[] = ramp.sole.slice();
const level: Foothold.IProps["ground"] = {
  height: (): number => 0,
  normal: (): IAutoMovieVector3 => up,
};

describe("footholdFind", () => {
  test("admits the requested point as the sole origin", () => {
    const found = footholdFind({ near: { x: 1, y: 5, z: 2 }, heading: 0, sole, ground: level, radius: 0 });
    assert.ok(found.success && found.value.position.y === 0 && found.value.position.x === 1);
  });
  test("refuses a short sole before a negative radius", () => {
    const short = footholdFind({ near: { x: 0, y: 0, z: 0 }, heading: 0, sole: sole.slice(0, 1), ground: level, radius: -1 });
    assert.equal(short.success === false && short.type, "sole");
    const negative = footholdFind({ near: { x: 0, y: 0, z: 0 }, heading: 0, sole, ground: level, radius: -1 });
    assert.equal(negative.success === false && negative.type, "radius");
  });
  test("passes a point refusal through at zero radius and asks for another point otherwise", () => {
    const flat = { height: (): number => 0, normal: () => null };
    const exact = footholdFind({ near: { x: 0, y: 0, z: 0 }, heading: 0, sole, ground: flat, radius: 0 });
    assert.equal(exact.success === false && exact.type, "normal");
    const searched = footholdFind({ near: { x: 0, y: 0, z: 0 }, heading: 0, sole, ground: flat, radius: 0.5 });
    assert.deepEqual(searched.success === false && [searched.type, searched.fix], ["search", "the requested point failed normal; give another point explicitly"]);
  });
});
