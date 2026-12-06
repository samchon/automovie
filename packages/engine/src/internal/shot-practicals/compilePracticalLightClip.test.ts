import type {
  IAutoMovieAffordance,
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMoviePointLight,
  IAutoMovieSpotLight,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compilePracticalLightClip } from "./compilePracticalLightClip";

type Input = Omit<IAutoMovieCompilePracticalLightMotion, "prop" | "objectMotions">;

const I: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const POINT: IAutoMoviePointLight = {
  id: "p",
  type: "point",
  transform: I,
  color: { r: 1, g: 1, b: 1, a: null, hex: null },
  intensity: 8,
  range: 12,
};
/** An emitter 1 m along the prop's local +x, facing the local +Y. */
const TIP: IAutoMovieAffordance = {
  id: "tip",
  kind: "socket",
  extent: null,
  frame: { ...I, translation: { x: 1, y: 0, z: 0 } },
};

function world(x: number, scale: number): IAutoMovieTransform {
  return { ...I, translation: { x, y: 0, z: 0 }, scale: { x: scale, y: 1, z: 1 } };
}

function input(over: Partial<Input> = {}): Input {
  return { id: "clip", duration: 2, light: POINT, emitter: TIP, ...over };
}

describe("compilePracticalLightClip", (): void => {
  test("places the emitter in each prepared world on the light's position track", (): void => {
    // Emitter at x = translation + 1 m × scale.
    const clip: IAutoMovieClip = compilePracticalLightClip(
      input(),
      [0, 1, 2],
      [world(0, 1), world(5, 2), world(10, 3)],
    );
    assert.deepEqual(clip, {
      id: "clip",
      name: null,
      duration: 2,
      loop: "none",
      tracks: [
        {
          channel: {
            kind: "pointer",
            pointer: "/lights/p/position",
            valueType: "vec3",
          },
          times: [0, 1, 2],
          values: [1, 0, 0, 7, 0, 0, 13, 0, 0],
          interpolation: "linear",
        },
      ],
    });
  });

  test("an on interval switches the intensity by step, from zero or from off", (): void => {
    const late: IAutoMovieClip = compilePracticalLightClip(
      input({ on: { start: 0.5, end: 1.5 } }),
      [0, 0.5, 1.5, 2],
      [I, I, I, I],
    );
    assert.deepEqual(late.tracks[1]!.times, [0, 0.5, 1.5]);
    assert.deepEqual(late.tracks[1]!.values, [0, 8, 0]);
    assert.equal(late.tracks[1]!.interpolation, "step");
    const early: IAutoMovieClip = compilePracticalLightClip(
      input({ on: { start: 0, end: 1 } }),
      [0, 1, 2],
      [I, I, I],
    );
    assert.deepEqual(early.tracks[1]!.times, [0, 1]);
    assert.deepEqual(early.tracks[1]!.values, [8, 0]);
  });

  test("a flicker scales the on intensity by area over its mean on its own grid", (): void => {
    const clip: IAutoMovieClip = compilePracticalLightClip(
      input({
        on: { start: 0, end: 1 },
        flicker: {
          times: [0, 0.5, 1],
          areas: [1, 3, 2],
          inside: [true, true, false],
          mean: 2,
        },
      }),
      [0, 1, 2],
      [I, I, I],
    );
    assert.equal(clip.tracks.length, 2);
    assert.deepEqual(clip.tracks[1]!.times, [0, 0.5, 1]);
    assert.deepEqual(clip.tracks[1]!.values, [4, 12, 0]);
  });

  test("a spot aims along the emitter's +Y turned by the prop", (): void => {
    const spot: IAutoMovieSpotLight = { ...POINT, type: "spot", coneAngle: 30 };
    // A spot shines along its own -z. Turning -z onto the emitter's +Y is a
    // quarter turn about +x, (sin 45°, 0, 0, cos 45°); a prop turned a
    // quarter about +z then composes q_z · q_x = (h, h, h, h) with h = 1/2.
    const s: number = Math.SQRT1_2;
    const clip: IAutoMovieClip = compilePracticalLightClip(
      input({ light: spot }),
      [0, 2],
      [I, { ...I, rotation: { x: 0, y: 0, z: s, w: s } }],
    );
    const rotation = clip.tracks[1]!;
    assert.deepEqual(rotation.channel, {
      kind: "pointer",
      pointer: "/lights/p/rotation",
      valueType: "quaternion",
    });
    const expected: number[] = [s, 0, 0, s, 0.5, 0.5, 0.5, 0.5];
    rotation.values.forEach((value: number, index: number): void =>
      assert.ok(Math.abs(value - expected[index]!) < 1e-12, `component ${index}`),
    );
  });
});
