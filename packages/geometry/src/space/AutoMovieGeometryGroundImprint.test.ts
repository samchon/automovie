import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryGroundImprint } from "./AutoMovieGeometryGroundImprint";

type ISurface = AutoMovieGeometryGroundImprint.ISurface;

const material: AutoMovieGeometryGroundImprint.IMaterial = {
  compliance: 1e-6, depth: 0.2, compression: 1, repose: 90, spacing: 0.0025, deviation: 1e-5,
};
const level: IAutoMovieMotionGround = { height: (): number => 0, normal: () => ({ x: 0, y: 1, z: 0 }) };

/** A flat plate about a point, turned in plan by an angle in radians. */
const plate = (width: number, depth: number, angle: number, x: number = 0, z: number = 0): ISurface => ({
  positions: ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).flatMap(([i, j]): number[] => {
    const [u, v] = [(i * width) / 2, (j * depth) / 2];
    return [x + u * Math.cos(angle) - v * Math.sin(angle), 0, z + u * Math.sin(angle) + v * Math.cos(angle)];
  }),
  indices: [0, 1, 2, 0, 2, 3],
});

/** A wheel about an axis along z, its lowest point on the ground at x. */
const wheel = (radius: number, width: number, x: number): ISurface => {
  const sides: number = 96;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < sides; ++i) {
    // It rolls without slipping.
    const angle: number = (2 * Math.PI * i) / sides - x / radius;
    for (const z of [-width / 2, width / 2]) positions.push(x + radius * Math.sin(angle), radius - radius * Math.cos(angle), z);
    const [a, b] = [2 * i, 2 * ((i + 1) % sides)];
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return { positions, indices };
};

const prepare = (props: Partial<AutoMovieGeometryGroundImprint.IProps>): AutoMovieGeometryGroundImprint.IPrepared => {
  const result = AutoMovieGeometryGroundImprint.prepare({ ground: level, material, contacts: [], ...props });
  assert.ok(result.success);
  return result.value;
};

/** Volume between the pressed and the undisturbed ground over a square about the zero. */
const volume = (ground: IAutoMovieMotionGround, half: number, spacing: number): number => {
  let sum: number = 0;
  const count: number = Math.round(half / spacing);
  for (let i: number = -count; i <= count; ++i)
    for (let j: number = -count; j <= count; ++j) sum += ground.height(i * spacing, j * spacing);
  return sum * spacing * spacing;
};

describe("AutoMovieGeometryGroundImprint", () => {
  test("sinks a plate by its pressure times the compliance, turned by any angle", () => {
    // 400 N on 0.1 by 0.2 m are 20 kPa, and 1e-6 m/Pa give 0.02 m.
    for (const angle of [0, Math.PI / 180, 0.4, 1.1]) {
      const { at, sunk } = prepare({ contacts: [{ start: 1, end: 2, load: 400, surface: () => plate(0.1, 0.2, angle) }] });
      // The columns that cover the plate miss its area by at most half a column all round.
      const share: number = ((0.1 + material.spacing) * (0.2 + material.spacing)) / (0.1 * 0.2) - 1;
      assert.ok(nclose(sunk(0)(1.5), 0.02, 0.02 * share), `${sunk(0)(1.5)} at ${angle}`);
      assert.equal(at(1).height(0, 0), -sunk(0)(1));
      assert.equal(at(0.9), level);
      assert.equal(sunk(0)(2), 0);
      assert.equal(at(9).height(0, 0), at(1).height(0, 0));
    }
  });

  test("raises beside the print what it does not compress and keeps the volume", () => {
    for (const compression of [0, 0.25, 1])
      for (const repose of [30, 90]) {
        const loose: AutoMovieGeometryGroundImprint.IMaterial = { ...material, spacing: 0.01, compression, repose };
        const { at } = prepare({ material: loose, contacts: [{ start: 1, end: 2, load: 400, surface: () => plate(0.1, 0.2, 0.3) }] });
        const pressed: number = -volume(prepare({ material: { ...loose, compression: 1, repose: 90 }, contacts: [{ start: 1, end: 2, load: 400, surface: () => plate(0.1, 0.2, 0.3) }] }).at(1), 0.5, 0.01);
        for (const t of [1, 2]) assert.ok(nclose(volume(at(t), 0.5, 0.01), -compression * pressed, 1e-12 * pressed + ulps(0.02, 10_000) * 1e-4));
      }
  });

  test("lets the wall of a print slide only when the body has left it", () => {
    const loose: AutoMovieGeometryGroundImprint.IMaterial = { ...material, spacing: 0.01, repose: 20 };
    const { at, prints } = prepare({ material: loose, contacts: [{ start: 1, end: 2, load: 800, surface: () => plate(0.1, 0.1, 0) }] });
    assert.deepEqual(prints.map(({ time }) => time), [1, 2]);
    // The edge of the print stands while the body fills it.
    assert.ok(at(1.5).height(0.05, 0) < 0 && at(1.5).height(0.06, 0) === 0);
    const steepest: number = Math.tan((20 * Math.PI) / 180) * 0.01 + 2 * material.deviation;
    for (let i: number = -20; i < 20; ++i) {
      const step: number = at(2).height((i + 1) * 0.01, 0) - at(2).height(i * 0.01, 0);
      assert.ok(Math.abs(step) <= steepest, `${step} at ${i}`);
    }
  });

  test("cuts one groove for a wheel that rolls two metres in one contact", () => {
    const soil: AutoMovieGeometryGroundImprint.IMaterial = { ...material, compliance: 1e-7, spacing: 0.02 };
    const { at, sunk, prints } = prepare({ material: soil, contacts: [{ start: 0, end: 4, load: 3000, surface: (t) => wheel(0.3, 0.2, t / 2) }] });
    const depth: number = -at(4).height(1, 0);
    assert.ok(depth > 0);
    for (let x: number = 0.2; x <= 1.8; x += 0.1) {
      const here: number = -at(4).height(x, 0);
      // One row of columns more or less among those along the pressed arc bears the load.
      assert.ok(nclose(here, depth, (depth * 0.02) / Math.sqrt(2 * 0.3 * depth)), `${here} at ${x}`);
      assert.equal(at(4).height(x, 0.2), 0);
    }
    // Ahead of the wheel the ground is still whole.
    assert.equal(at(1).height(1.4, 0), 0);
    assert.ok(sunk(0)(2) > 0);
    assert.ok(prints.every(({ time }, i: number): boolean => i === 0 || time >= prints[i - 1]!.time));
  });

  test("keeps an older print beside and below a new one", () => {
    const wide = { start: 1, end: 2, load: 400, surface: () => plate(0.1, 0.2, 0) };
    const narrow = { start: 3, end: 4, load: 400, surface: () => plate(0.05, 0.05, 0.6) };
    const { at } = prepare({ contacts: [narrow, wide] });
    assert.ok(at(3).height(0, 0) < at(2).height(0, 0));
    assert.equal(at(3).height(0, 0.09), at(2).height(0, 0.09));
    // The same body sinks no deeper into its own print.
    const again = prepare({ contacts: [wide, { ...wide, start: 3, end: 4 }] });
    assert.ok(nclose(again.at(3).height(0, 0), again.at(1).height(0, 0), ulps(0.02, 100)));
  });

  test("presses a slope from the height it has, and a pose without a load as it stands", () => {
    const slope: IAutoMovieMotionGround = { height: (x: number): number => x / 2 };
    const { at, sunk } = prepare({
      ground: slope,
      contacts: [{ start: 0, end: 1, surface: () => ({ positions: [-0.05, 0, -0.05, 0.05, 0, -0.05, 0.05, 0, 0.05, -0.05, 0, 0.05], indices: [0, 1, 2, 0, 2, 3] }) }],
    });
    // The upper half of the slope is cut to the level of the body, and the lower half is not reached.
    assert.equal(at(0).height(0.04, 0), 0);
    assert.equal(at(0).height(-0.04, 0), -0.02);
    assert.equal(sunk(0)(0.5), 0);
  });

  test("invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity", () => {
    const makeContact = (load: number) => {
      let surfaceCalls: number = 0;
      const contact: AutoMovieGeometryGroundImprint.IContact = {
        start: 1,
        end: 2,
        load,
        surface: (t: number): ISurface => {
          ++surfaceCalls;
          return plate(0.1, 0.2, 0, (t - 1) * 0.02, 0);
        },
      };
      // Direct IContact.surface invocation produces a valid finite triangle surface.
      const direct: ISurface = contact.surface(1.5);
      assert.equal(direct.indices.length, 6);
      assert.equal(direct.positions.length, 12);
      surfaceCalls = 0;
      return { contact, calls: (): number => surfaceCalls };
    };

    const run = (load: number) => {
      let baseReads: number = 0;
      const countedGround: IAutoMovieMotionGround = {
        height: (): number => {
          ++baseReads;
          return 0;
        },
        normal: () => ({ x: 0, y: 1, z: 0 }),
      };
      const { contact, calls } = makeContact(load);
      const prepared = prepare({
        ground: countedGround,
        material: { ...material, spacing: 0.01 },
        contacts: [contact],
      });
      const buildCalls: number = calls();
      assert.ok(buildCalls >= 1);

      // Repeated at(t) and sunk(0)(t) probes never replay contact.surface.
      const sink = prepared.sunk(0);
      const samples = [0.5, 1, 1.5, 2, 3].map((t) => ({
        t,
        h: prepared.at(t).height(0, 0),
        far: prepared.at(t).height(5, 5),
        s: sink(t),
      }));
      assert.equal(calls(), buildCalls);
      assert.equal(samples[0]!.h, 0);
      assert.equal(samples[0]!.s, 0);
      assert.ok(samples[1]!.s > 0 && samples[2]!.s > 0);
      assert.equal(samples[3]!.s, 0);
      assert.equal(samples[4]!.far, 0);
      assert.ok(baseReads > 0);
      return samples;
    };

    const base = run(400);
    const edited = run(800);
    assert.notDeepEqual(edited, base);
    const restored = run(400);
    assert.deepEqual(restored, base);
  });
});
