import type { IAutoMovieRigMaterial, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { scrapeSound } from "../sound-planning/scrapeSound";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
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
  return slides({ motion, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 } }, { start: 0, end: 2 }, 1 / 24);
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
    assert.deepEqual(prepare.mock.calls.map(([props]) => props.bodies), [Int32Array.of(0, 1)]);
    prepare.mockClear();
    assert.deepEqual(heard(pass(2, {})), []);
    assert.equal(prepare.mock.calls.length, 0);
  } finally {
    prepare.mockRestore();
  }
});

test("what rests, and matter that does not say how it scrapes, is silent", (): void => {
  assert.deepEqual(heard(pass(0, { scraping: -1 })), []);
  assert.deepEqual(heard(pass(2, {})), []);
});

test("a scrape is one noise of the surface that follows the speed and fades at its end", (): void => {
  const { node, seconds } = scrapeSound(-1, [{ at: 0, value: 1 }, { at: 1, value: 3 }, { at: 2, value: 1 }]);
  assert.equal(seconds, 2);
  assert.ok(node.type === "gain" && typeof node.gain !== "number");
  assert.deepEqual(node.input, { type: "noise", power: -1 });
  const [slow, fast, end] = node.gain;
  assert.ok(Math.abs(fast!.value / slow!.value - 3) < 1e-12);
  assert.deepEqual(end, { at: 2, value: 0 });
});
