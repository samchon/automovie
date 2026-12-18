import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentStep,
  IAutoMovieGarmentSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../garment-cut/cutGarment";
import { moveGarment } from "./moveGarment";
import { wearGarment } from "./wearGarment";

const GRAVITY: number = 9.80665;
const [WIDTH, HEIGHT, DURATION] = [0.3, 0.1, 0.04];

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};

/** A tube 0.6 around of two panels, its upper rim along `Y = 0`. */
function tube(holds: IAutoMovieGarmentDeclaration["holds"]): IAutoMovieGarmentCut {
  const cut = cutGarment({
    name: "tube",
    density: fabric.density,
    spacing: 0.05,
    pieces: (["front", "back"] as const).map((id) => ({
      id,
      grain: { x: 0, y: 1 },
      placement: {
        translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
        turn: { y: id === "front" ? 0 : 180 },
      },
      runs: [
        { id: "waist", from: { x: WIDTH / 2, y: 0 }, allowance: 0, opening: "waist" },
        { id: "left", from: { x: -WIDTH / 2, y: 0 }, allowance: 0 },
        { id: "hem", from: { x: -WIDTH / 2, y: -HEIGHT }, allowance: 0, opening: "hem" },
        { id: "right", from: { x: WIDTH / 2, y: -HEIGHT }, allowance: 0 },
      ],
    })),
    seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
      id: a!,
      a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
      b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
    })),
    holds,
  });
  assert.ok(cut.success, JSON.stringify(cut));
  return cut.value;
}

/** A closed upright prism around the Y axis. */
function post(radius: number): IAutoMovieGarmentSupport["wearer"] {
  const sides: number = 16;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0.7, 1.2])
    for (let i: number = 0; i < sides; ++i) {
      const angle: number = 2 * Math.PI * i / sides;
      positions.push(radius * Math.cos(angle), y, -radius * Math.sin(angle));
    }
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  for (let i: number = 0; i < sides; ++i) {
    const next: number = (i + 1) % sides;
    indices.push(i, next, next + sides, i, next + sides, i + sides);
    indices.push(2 * sides, next, i, 2 * sides + 1, i + sides, next + sides);
  }
  return { positions, indices, joints: {} };
}

function support(radius: number): IAutoMovieGarmentSupport {
  return { wearer: post(radius), at: { x: 0, y: 1, z: 0 }, fabric, clearance: 0.002, stretch: 0.08 };
}

/** The body moved as one, with the origin of the placements on it. */
function shift({ wearer, at }: IAutoMovieGarmentSupport, x: number, y: number, friction: number = 0): IAutoMovieGarmentStep {
  return {
    duration: DURATION, friction, at: { x: at.x + x, y: at.y + y, z: at.z },
    positions: Array.from(wearer.positions, (value, i) => value + [x, y, 0][i % 3]!),
  };
}

/** The mass-weighted mean of a cloth's positions or velocities. */
function mean({ topology }: IAutoMovieGarmentCut, values: Float64Array): number[] {
  const total: number = topology!.masses.reduce((sum, mass) => sum + mass, 0);
  return [0, 1, 2].map((k) =>
    topology!.masses.reduce((sum, mass, i) => sum + mass * values[3 * i + k]!, 0) / total);
}

function move(cut: IAutoMovieGarmentCut, on: IAutoMovieGarmentSupport, fit: IAutoMovieGarmentFit, step: IAutoMovieGarmentStep): IAutoMovieGarmentFit {
  const result = moveGarment(cut, on, fit, step);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("moveGarment", () => {
  it("lets a cloth that nothing holds fall by its weight alone", () => {
    const cut = tube([]);
    const on = support(0.03);
    // A round tube, clear of the post.
    const radius: number = WIDTH / Math.PI;
    const positions: Float64Array = new Float64Array(3 * cut.topology!.masses.length);
    for (const [i, { x, y }] of cut.topology!.flat.entries()) {
      const angle: number = Math.PI * x / WIDTH + (cut.topology!.panels[i] === "front" ? 0 : Math.PI);
      positions.set([radius * Math.sin(angle), 1 + y, radius * Math.cos(angle)], 3 * cut.topology!.particles[i]!);
    }
    let fit: IAutoMovieGarmentFit = { positions, extension: 0 };
    let height: number = mean(cut, positions)[1]!;
    // Implicit Euler gains the same speed each step, whatever the cloth does inside.
    for (let step: number = 1; step < 4; ++step) {
      fit = move(cut, on, fit, shift(on, 0, 0));
      const speed: number[] = mean(cut, fit.velocity!);
      assert.ok(nclose(speed[1]!, -step * GRAVITY * DURATION, 1e-3), `${speed}`);
      assert.ok(Math.abs(speed[0]!) < 1e-3 && Math.abs(speed[2]!) < 1e-3);
      height += speed[1]! * DURATION;
      assert.ok(nclose(mean(cut, fit.positions)[1]!, height, 1e-9));
    }
  });

  it("is carried by a body that pushes it aside, and stays around it", () => {
    const cut = tube([{ opening: "waist" }]);
    const on = support(0.06);
    const worn = wearGarment(cut, on);
    assert.ok(worn.success, JSON.stringify(worn));
    let fit: IAutoMovieGarmentFit = worn.value;
    let under: IAutoMovieGarmentSupport = on;
    const [from] = mean(cut, fit.positions);
    for (let step: number = 0; step < 3; ++step) {
      const next: IAutoMovieGarmentStep = shift(under, 0.05, 0);
      fit = move(cut, under, fit, next);
      under = { ...under, at: next.at, wearer: { ...under.wearer, positions: next.positions } };
    }
    assert.ok(mean(cut, fit.positions)[0]! - from! > 0.05);
    for (const { particles } of cut.topology!.rims) {
      const quarters: Set<number> = new Set(particles.map((i) =>
        Math.floor((Math.atan2(fit.positions[3 * i + 2]!, fit.positions[3 * i]! - 0.15) / Math.PI + 1) * 2) % 4));
      assert.equal(quarters.size, 4);
    }
  });

  it("rises with a tight body by friction and slips down without it", () => {
    const cut = tube([{ opening: "waist" }]);
    const on = support(0.095);
    const worn = wearGarment(cut, on);
    assert.ok(worn.success, JSON.stringify(worn));
    assert.ok(worn.value.extension > 0.005, `${worn.value.extension}`);
    const loose: IAutoMovieGarmentCut = { ...cut, holds: [] };
    const rise = (friction: number): number =>
      mean(cut, move(loose, on, worn.value, shift(on, 0, 0.002, friction)).velocity!)[1]!;
    assert.ok(nclose(rise(0), -GRAVITY * DURATION, 0.01), `${rise(0)}`);
    // The grip holds to within the source's threshold of slip.
    assert.ok(nclose(rise(0.5), 0.002 / DURATION, 2e-3), `${rise(0.5)}`);
  });

  it("hangs by what holds it, follows the hand exactly and falls once let go", () => {
    const cut = tube([{ opening: "waist" }]);
    const on = support(0.06);
    const worn = wearGarment(cut, on);
    assert.ok(worn.success, JSON.stringify(worn));
    const loose: IAutoMovieGarmentCut = { ...cut, holds: [] };
    const rim: readonly number[] = [
      ...new Set(cut.topology!.rims.filter(({ names }) => names.includes("waist")).flatMap(({ particles }) => particles)),
    ];
    assert.ok(rim.length > 3);
    const place = ({ positions }: IAutoMovieGarmentFit, i: number, lift: number) =>
      ({ x: positions[3 * i]!, y: positions[3 * i + 1]! + lift, z: positions[3 * i + 2]! });
    let fit: IAutoMovieGarmentFit = worn.value;
    for (const lift of [0.01, 0]) {
      const grips = rim.map((particle) => ({ particle, position: place(fit, particle, lift) }));
      fit = move(loose, on, fit, { ...shift(on, 0, 0), grips });
      for (const { particle: i, position } of grips)
        assert.deepEqual(place(fit, i, 0), position);
    }
    const height: number = mean(cut, fit.positions)[1]!;
    assert.ok(nclose(height, mean(cut, worn.value.positions)[1]! + 0.01, 1e-3),
      `${height - mean(cut, worn.value.positions)[1]!}`);
    for (let step: number = 0; step < 2; ++step) fit = move(loose, on, fit, shift(on, 0, 0));
    assert.ok(mean(cut, fit.positions)[1]! < height - GRAVITY * DURATION ** 2);
  });

  it("refuses figures that no movement has", () => {
    const cut = tube([]);
    const on = support(0.03);
    const fit: IAutoMovieGarmentFit = { positions: new Float64Array(3), extension: 0 };
    const refused = moveGarment(cut, { ...on, fabric: { ...fabric, damping: 1 } }, fit, {
      ...shift(on, 0, 0), duration: 0, friction: -1, positions: [0, 0, 0],
      grips: [0, 0, 0.5].map((particle) => ({ particle, position: { x: 0, y: 0, z: 0 } })),
    });
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ axis }) => axis),
      ["positions", "fabric.damping", "duration", "friction", "positions", "grips[1].particle", "grips[2].particle"]);
  });
});
