import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aimYawPitch } from "./aimYawPitch";
import type { IAutoMovieTransform, IAutoMovieYawPitch } from "@automovie/interface";

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;
const O = { x: 0, y: 0, z: 0 };

describe("aimYawPitch", (): void => {
  test("reads straight ahead (+z) as no turn", (): void => {
    const aim = aimYawPitch(O, { x: 0, y: 0, z: 2 }, 0);
    assert.ok(close(aim.yawDeg, 0) && close(aim.pitchDeg, 0));
  });

  test("reads +x as a quarter turn and a 45 degree rise", (): void => {
    assert.ok(close(aimYawPitch(O, { x: 1, y: 0, z: 0 }, 0).yawDeg, 90));
    assert.ok(close(aimYawPitch(O, { x: 0, y: 1, z: 1 }, 0).pitchDeg, 45));
  });

  test("subtracts the actor's facing", (): void => {
    assert.ok(close(aimYawPitch(O, { x: 1, y: 0, z: 0 }, 90).yawDeg, 0));
    assert.ok(close(aimYawPitch(O, { x: 1, y: 0, z: 0 }, 450).yawDeg, 0));
  });

  test("aims at a coincident target as no turn", (): void => {
    assert.deepEqual(aimYawPitch({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }, 30), { yawDeg: 0, pitchDeg: 0 });
  });

  test("keeps the direction of endpoints near the double's limit", (): void => {
    const big = Number.MAX_VALUE * 0.9;
    const aim = aimYawPitch({ x: -big, y: 0, z: -big }, { x: big, y: 0, z: big }, 0);
    assert.ok(close(aim.yawDeg, 45) && close(aim.pitchDeg, 0));
  });

  test("keeps the direction of a subnormal separation", (): void => {
    const aim = aimYawPitch(O, { x: 0, y: 5e-324, z: 5e-324 }, 0);
    assert.ok(close(aim.pitchDeg, 45));
  });
});


const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("aimYawPitch", () => {
  const cases: readonly {
    name: string;
    target: IAutoMovieTransform["translation"];
    facing: number;
    expected: IAutoMovieYawPitch;
  }[] = [
    {
      name: "straight ahead",
      target: { x: 0, y: 0, z: 2 },
      facing: 0,
      expected: { yawDeg: 0, pitchDeg: 0 },
    },
    {
      name: "up and to the right",
      target: { x: 2, y: 2, z: 0 },
      facing: 0,
      expected: { yawDeg: 90, pitchDeg: 45 },
    },
    {
      name: "directly above",
      target: { x: 0, y: 2, z: 0 },
      facing: 0,
      expected: { yawDeg: 0, pitchDeg: 90 },
    },
    {
      name: "left in the actor frame",
      target: { x: 0, y: 0, z: 2 },
      facing: 90,
      expected: { yawDeg: -90, pitchDeg: 0 },
    },
    {
      name: "coincident with the actor",
      target: REST.translation,
      facing: 90,
      expected: { yawDeg: 0, pitchDeg: 0 },
    },
  ];
  for (const { name, target, facing, expected } of cases)
    test(`aims ${name}`, () => {
      const angles = aimYawPitch(
        REST.translation,
        target,
        facing,
      );
      assert.ok(Math.abs(angles.yawDeg - expected.yawDeg) <= 1e-9);
      assert.ok(Math.abs(angles.pitchDeg - expected.pitchDeg) <= 1e-9);
    });
});
