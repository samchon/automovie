import type { AutoMovieSoundNode, IAutoMovieRigMaterial, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { scrapeSound } from "../sound-planning/scrapeSound";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { slides } from "./slides";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A post that passes a wall with a speed while it touches it from 1 s to 3 s. */
function pass(speed: number, material: Partial<IAutoMovieRigMaterial>): IAutoMovieStagedMotion {
  const coming: IAutoMovieStagedMotion = postMotion(ORIGIN, { x: speed, y: 0, z: 0 });
  const [body] = coming.bodies as readonly [IAutoMovieStagedMotion["bodies"][number]];
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({ rig: { ...body.rig.rig, materials: [{ id: "wood", ...material }] } });
  assert.ok(rig.success);
  function side(number: number): IAutoMovieStagedMotion["relations"][number]["a"] {
    return { type: "fixed", body: number, link: 0, site: -1, transform: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } } };
  }
  return { ...pairMotion({ ...coming, bodies: [{ ...body, rig: rig.value }] }, postMotion(ORIGIN, ORIGIN), "wall"),
    relations: [{ statement: { path: ["scrape"], passes: [] }, interval: { start: 1, end: 3 }, a: side(0), b: side(1),
      lead: -1 }] };
}

function heard(motion: IAutoMovieStagedMotion): ReturnType<typeof slides> {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(scene.success);
  return slides(scene.value, { start: 0, end: 2 }, 1 / 24);
}

test("what slides is heard with its speed, as long as it slides in the shot", (): void => {
  const [slide, ...others] = heard(pass(2, { scraping: -1 }));
  assert.ok(slide && slide.unread === null && !others.length);
  assert.deepEqual([slide.second, slide.power, slide.speeds.length, slide.speeds.at(-1)!.at], [1, -1, 25, 1]);
  for (const { value } of slide.speeds) assert.ok(Math.abs(value - 2) < 1e-9);
});

test("only the bodies that slide on each other are read", (): void => {
  const motion: IAutoMovieStagedMotion = pass(2, { scraping: -1 });
  const [, wall] = motion.bodies;
  const beside: IAutoMovieStagedMotion = { ...motion, bodies: [...motion.bodies, { ...wall!, id: "beside" }],
    orders: motion.orders.map((order) => ({ ...order, bodies: Int32Array.of(0, 1, 2) })) };
  const prepare = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare");
  try {
    const alone: ReturnType<typeof heard> = heard(motion);
    prepare.mockClear();
    const [slide] = heard(beside);
    assert.deepEqual(slide, alone[0]);
    assert.deepEqual(prepare.mock.calls.at(-1)![0].bodies, Int32Array.of(0, 1));
  } finally {
    prepare.mockRestore();
  }
});

test("what rests, and matter that does not say how it scrapes, is silent", (): void => {
  assert.deepEqual(heard(pass(0, { scraping: -1 })), []);
  assert.deepEqual(heard(pass(2, {})), []);
});

test("a rough and a smooth surface are equally loud, and the smooth one is duller", (): void => {
  /** Amplitude and centre of each octave. */
  function octaves(power: number): readonly (readonly [number, number])[] {
    const { node } = scrapeSound(power, [{ at: 0, value: 1 }, { at: 2, value: 1 }]);
    assert.ok(node.type === "gain" && node.input.type === "sum");
    return node.input.inputs.map((input: AutoMovieSoundNode): readonly [number, number] => {
      assert.ok(input.type === "gain" && input.input.type === "filter");
      return [input.gain as number, input.input.hz as number];
    });
  }
  function loudness(power: number): number {
    return octaves(power).reduce((sum, [gain, hz]): number => sum + gain * gain * hz, 0);
  }
  for (const [gain] of octaves(0)) assert.ok(Math.abs(gain - 1) < 1e-12);
  assert.ok(Math.abs(loudness(-2) / loudness(0) - 1) < 1e-12);
  assert.ok(octaves(-2)[0]![0] > octaves(-1)[0]![0]);
  assert.equal(scrapeSound(-1, [{ at: 0, value: 1 }, { at: 2, value: 1 }]).seconds, 2);
});
