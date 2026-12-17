import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentEquilibrium as Equilibrium, AutoMovieCoreGarmentFabric, AutoMovieCoreGarmentSurface } from "@automovie/core";
import type {
  IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieSoftBodySurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { visitGarmentStrain } from "../garment-section/visitGarmentStrain";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import type { ISkirtPlane } from "./ISkirtPlane";
import { checkSkirtSupport } from "./checkSkirtSupport";
import { equilibrateSkirt } from "./equilibrateSkirt";
import { inspectSkirt } from "./inspectSkirt";
import { inspectSkirtStep } from "./inspectSkirtStep";
import { inspectSkirtStrain } from "./inspectSkirtStrain";
import { measureSkirtExtension } from "./measureSkirtExtension";
import { measureSkirtStrain } from "./measureSkirtStrain";
import { prepareSkirtLimit } from "./prepareSkirtLimit";
import { prepareSkirtProjection } from "./prepareSkirtProjection";
import { prepareSkirtSweep } from "./prepareSkirtSweep";
import { skirtEdges } from "./skirtEdges";
import { skirtGap } from "./skirtGap";
import { skirtSkinPlanes } from "./skirtSkinPlanes";

/** Synthetic four-arc control from the garment-patterns drafting study, in metres. */
const input: Skirt.IDraft = {
  frontLeft: { waist: 0.17, hip: 0.23, centre: 0.08, depth: 0.1 },
  frontRight: { waist: 0.174, hip: 0.238, centre: 0.09, depth: 0.1 },
  backLeft: { waist: 0.186, hip: 0.25, centre: 0.1, depth: 0.12 },
  backRight: { waist: 0.19, hip: 0.258, centre: 0.11, depth: 0.12 },
  length: 0.5, hipDrop: 0.2, flare: 0.04, density: 0.2, spacing: 0.08,
};
const hanger: Skirt.ISupport = { waist: { x: 0, y: 1, z: 0 }, clearance: 0.002 };
const settings: Skirt.ISettings = {
  step: 1 / 120, steps: 900, iterations: 24, compliance: 0.002, bendCompliance: 0.1,
  stretch: 0.08, speed: 0.005,
};

function admitted<T>(result: Skirt.Result<T>): T {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("opposite shears exchange the long bias without losing the short one", () => {
  const cut = admitted(Skirt.draft(input));
  const panel = cut.pattern.panels[0]!;
  const grain = { x: 1, y: 0 };
  const pattern = { ...cut.pattern, panels: [{ ...panel, grain }] };
  const topology = {
    ...cut.topology, flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    indices: [0, 1, 2], particles: [0, 1, 2], panels: [panel.id, panel.id, panel.id],
  };
  // For this height 1 + h² rounds to 1. Subtracting the squared
  // coupling from the Gram product would report a collapsed face.
  const height = 2 ** -28;
  for (const sign of [-1, 1]) {
    const positions = [0, 0, 0, 1, 0, 0, sign, height, 0];
    let seen = 0;
    assert.ok(visitGarmentStrain(topology, pattern, positions,
      (face, principal, area, shear, warp, weft, coupling, plus, minus) => {
        ++seen;
        assert.equal(face, 0);
        assert.equal(area, height);
        assert.equal(coupling, sign);
        assert.ok(nclose(shear, sign * (Math.PI / 2 - Math.atan(height)), 1e-15));
        assert.ok(nclose(principal, Math.SQRT2, 1e-15));
        assert.equal(warp, 1);
        assert.equal(weft, 1);
        assert.ok(nclose(sign > 0 ? minus : plus, height / Math.SQRT2, 1e-22));
        assert.ok(nclose(sign > 0 ? plus : minus, Math.SQRT2, 1e-15));
      }));
    assert.equal(seen, 1);
  }
  assert.equal(visitGarmentStrain(topology, pattern, [0, 0, 0, 1, 0, 0, 1, 0, 0], () => assert.fail()), false);
});

test("both diagonals converge to the cylinder metric under refinement and phase perturbation", () => {
  const cut = admitted(Skirt.draft(input));
  for (const phase of [0, 0.013]) for (const flipped of [false, true]) {
    let prior = Infinity;
    for (const count of [12, 24, 48]) {
      const angle = 2 * Math.PI / count;
      const flat = [];
      const indices: number[] = [];
      const positions: number[] = [];
      for (let i = 0; i <= count; ++i) {
        for (const y of [0, 1]) {
          flat.push({ x: angle*i, y });
          positions.push(Math.sin(angle*i + phase), y, Math.cos(angle*i + phase));
        }
        const a = 2*i;
        if (i) indices.push(...(flipped ? [a-2, a, a-1, a-1, a, a+1] : [a-2, a, a+1, a-2, a+1, a-1]));
      }
      const topology = { ...cut.topology, flat, indices, particles: flat.map((_, i) => i),
        panels: flat.map(() => cut.pattern.panels[0]!.id) };
      const measured = measureSkirtStrain({ ...cut, topology }, Float64Array.from(positions));
      assert.ok(measured);
      assert.ok(nclose(measured.peak.principal.ratio, 1, 1e-13));
      assert.ok(nclose(measured.minimum, Math.sin(angle / 2) / (angle / 2), 1e-13));
      assert.ok(1 - measured.minimum < prior);
      prior = 1 - measured.minimum;
    }
  }
});

/** A stationary hip prominence, shifted independently of the waist. */
function wearer(shift: number, waist: number = 0.103, width: number = 1, vertical: boolean = false): IAutoMovieGarmentWearer {
  const positions: number[] = [];
  const indices: number[] = [];
  const sections: number[][] = [[1.05, waist, 0], [1, waist, 0], [0.8, 0.143, shift], [0.4, 0.1, 0]];
  if (vertical) sections.splice(2, 0, [0.94, waist, 0]);
  for (const [row, section] of sections.entries())
    for (let i: number = 0; i < 48; ++i) {
      const angle: number = i * Math.PI / 24;
      positions.push(section[2]! + width * section[1]! * Math.sin(angle), section[0]!,
        section[1]! * Math.cos(angle) / width);
      if (!row) continue;
      const a: number = 48 * row + i;
      const b: number = 48 * row + (i + 1) % 48;
      indices.push(a - 48, a, b, a - 48, b, b - 48);
    }
  return { positions, indices, joints: {} };
}

test("preserve each measured arc and add its own ease before folding", () => {
  const waist: IAutoMovieGarmentSection = { center: hanger.waist,
    frontLeft: 0.166, frontRight: 0.17, backLeft: 0.182, backRight: 0.186 };
  const hip: IAutoMovieGarmentSection = { center: { ...hanger.waist, y: 0.8 },
    frontLeft: 0.22, frontRight: 0.228, backLeft: 0.24, backRight: 0.248 };
  function shaping(q: Skirt.IQuarter): Skirt.IShaping {
    return { centre: q.centre, depth: q.depth, waistEase: 0.004, hipEase: 0.01 };
  }
  const style: Skirt.IStyle = { ...input,
    frontLeft: shaping(input.frontLeft), frontRight: shaping(input.frontRight),
    backLeft: shaping(input.backLeft), backRight: shaping(input.backRight) };
  const cut: Skirt.ICut = admitted(Skirt.fromSections(waist, hip, style));
  const changed: Skirt.ICut = admitted(Skirt.fromSections(waist, { ...hip, backRight: 0.25 }, style));
  assert.ok(nclose(cut.foldArea, 0.00532, 1e-14));
  assert.ok(nclose(changed.foldArea - cut.foldArea, 0.00012, 1e-14));
  assert.ok(nclose(changed.circumferences[0]!, 0.72, 1e-14));
  assert.ok(!Skirt.fromSections({ ...waist, backLeft: -0.001 }, hip, style).success);
});

test("a controlling section widens only its own quarter and allowances stay outside the sewn metric", () => {
  const waist = { center: hanger.waist, frontLeft: 0.17, frontRight: 0.174, backLeft: 0.186, backRight: 0.19 };
  const hip = { center: { ...hanger.waist, y: 0.8 }, frontLeft: 0.23, frontRight: 0.238, backLeft: 0.25, backRight: 0.258 };
  function shape(q: Skirt.IQuarter): Skirt.IShaping {
    return { centre: q.centre, depth: q.depth, waistEase: 0, hipEase: 0 };
  }
  const style: Skirt.IStyle = {
    ...input, frontLeft: shape(input.frontLeft), frontRight: shape(input.frontRight),
    backLeft: shape(input.backLeft), backRight: shape(input.backRight),
  };
  const reference = admitted(Skirt.fromSections(waist, hip, style));
  const ease = { frontLeft: 0.002, frontRight: 0, backLeft: 0, backRight: 0 };
  const section = { ...hip, center: { ...hanger.waist, y: 0.75 }, frontLeft: 0.243 };
  const profile = [{ section, ease }, { section: { ...section, frontLeft: 0.239 }, ease }];
  const controlled = admitted(Skirt.fromSections(waist, hip, { ...style, profile }));
  const allowed = admitted(Skirt.fromSections(waist, hip, {
    ...style, profile: [...profile].reverse(), allowances: { waist: 0.005, seam: 0.01, hem: 0.02 },
  }));
  assert.deepEqual(allowed.topology, controlled.topology);
  assert.ok(nclose(allowed.circumferences[0]!, reference.circumferences[0]!, 1e-14));
  assert.ok(nclose(allowed.circumferences.at(-1)! - reference.circumferences.at(-1)!, 0.005, 1e-14));
  assert.deepEqual(allowed.pattern.panels[1]!.darts, reference.pattern.panels[1]!.darts);
  assert.deepEqual(allowed.pattern.panels[0]!.edges.map((e) => e.allowance), [0.005, 0.01, 0.02, 0.01]);
  assert.ok(!Skirt.fromSections(waist, hip, { ...style, profile: [{ section: waist, ease }] }).success);
  const near = { ...section, center: { ...waist.center, y: waist.center.y - 0.001 } };
  const insufficient = Skirt.fromSections(waist, hip, { ...style, profile: [{ section: near, ease }] });
  assert.ok(!insufficient.success && insufficient.errors.some((e) => e.path === "profile[0].frontLeft"));
});

test("retained darts keep the gross mass and two open rims through refinement", () => {
  for (const spacing of [0.08, 0.04]) {
    const cut: Skirt.ICut = admitted(Skirt.draft({ ...input, spacing }));
    const { masses, indices, particles, seams, rims } = cut.topology;
    assert.ok(nclose(cut.foldArea, 0.00532, 1e-14));
    assert.ok(nclose(masses.reduce((a: number, b: number): number => a + b, 0), 0.1016, 1e-13));
    assert.ok(nclose(cut.circumferences[0]!, 0.72, 1e-13));
    assert.ok(nclose(cut.circumferences[cut.drops.indexOf(0.2)]!, 0.976, 1e-13));
    assert.ok(nclose(cut.circumferences.at(-1)!, 1.216, 1e-13));
    const sides: Map<number, number> = new Map();
    for (let j: number = 0; j < indices.length; ++j) {
      const a: number = particles[indices[j]!]!;
      const b: number = particles[indices[j % 3 === 2 ? j - 2 : j + 1]!]!;
      const key: number = Math.min(a, b) * masses.length + Math.max(a, b);
      sides.set(key, (sides.get(key) ?? 0) + Math.sign(b - a));
    }
    assert.equal(masses.length - sides.size + indices.length / 3, 0);
    assert.equal(rims.length, 2);
    for (const rim of rims)
      for (const [i, a] of rim.particles.entries()) {
        const b: number = rim.particles[(i + 1) % rim.particles.length]!;
        const key: number = Math.min(a, b) * masses.length + Math.max(a, b);
        assert.equal(sides.get(key), Math.sign(b - a));
        sides.delete(key);
      }
    for (const incidence of sides.values()) assert.equal(incidence, 0);
    assert.equal(seams.length, 6);
    for (const seam of seams) {
      for (const [j, a] of seam.a.entries()) assert.equal(particles[a], particles[seam.b[j]!]!);
      if (!seam.id.startsWith("dart")) {
        const notch: number = seam.notches.indexOf(seam.id + "-hip");
        assert.ok(nclose(cut.topology.flat[seam.b[notch]!]!.y, -0.2, 1e-14));
      }
    }
  }
});

test("a free hem settles under gravity and the band supports the whole cut", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const fit: Skirt.IFit = admitted(Skirt.fit(cut, hanger, settings));
  assert.equal(fit.support, "prescribed");
  assert.equal(fit.clearance, null);
  assert.ok(nclose(fit.reaction, 0.1016 * 9.80665, 0.01), String(fit.reaction));
  assert.ok(fit.speed <= settings.speed);
  assert.ok(fit.hemHeight > 0.47 && fit.hemHeight < 0.53);
  assert.ok(nclose(fit.waistError, 0, 1e-14) && nclose(fit.seamResidual, 0, 1e-14));
  // Virtual work: lift the whole band, holding the rest of the
  // *delivered* shell fixed. Its potential derivative is the reaction.
  const edges = skirtEdges(cut.topology);
  const columns: number = cut.topology.rims[0]!.particles.length;
  function potential(lift: number): number {
    const p: Float64Array = fit.positions.slice();
    let energy: number = 0;
    for (let i: number = 0; i < columns; ++i) {
      p[3*i+1]! += lift;
      energy += lift * cut.topology.masses[i]! * 9.80665;
    }
    for (const { a, b, rest, bend } of edges) {
      if (a >= columns && b >= columns) continue;
      const length: number = Math.hypot(p[3*a]! - p[3*b]!, p[3*a+1]! - p[3*b+1]!,
        p[3*a+2]! - p[3*b+2]!);
      energy += (length - rest) ** 2 / (2 * (bend ? settings.bendCompliance : settings.compliance));
    }
    return energy;
  }
  const h: number = 1e-7;
  assert.ok(nclose((potential(h) - potential(-h)) / (2*h), fit.reaction, 1e-7));
  const retimed: Skirt.IFit = admitted(Skirt.fit(cut, hanger, { ...settings, step: settings.step / 2 }));
  assert.deepEqual(retimed.positions, fit.positions);
  const refined: Skirt.IFit = admitted(Skirt.fit(admitted(Skirt.draft({ ...input, spacing: 0.04 })),
    hanger, { ...settings, step: 1 / 240, steps: 1800 }));
  assert.ok(nclose(refined.reaction, fit.reaction, 0.01));
  assert.ok(nclose(refined.hemHeight, fit.hemHeight, 0.01));
});

test("release deep darts without overturning the cloth after an asymmetric edit", () => {
  for (const edit of [0, 0.005]) {
    const cut: Skirt.ICut = admitted(Skirt.draft({
      ...input, length: 0.6, spacing: 0.04,
      frontLeft: { ...input.frontLeft, hip: 0.26 + edit },
      frontRight: { ...input.frontRight, hip: 0.26 },
      backLeft: { ...input.backLeft, hip: 0.27 },
      backRight: { ...input.backRight, hip: 0.27 },
    }));
    const fit: Skirt.IFit = admitted(Skirt.fit(cut, hanger, settings));
    // Integrate the two untrimmed trapezoids, including all dart intake.
    const area: number = 0.6 * (1.06 + edit + 4 * 0.04 * (0.3 / 0.2 - 1));
    assert.ok(nclose(fit.mass, area * input.density, 1e-13));
    assert.ok(nclose(fit.reaction, fit.mass * 9.80665, 0.01));
    assert.ok(fit.stretch <= settings.stretch && fit.speed <= settings.speed);
    assert.equal(fit.seamResidual, 0);
    assert.equal(fit.waistError, 0);
  }
});

test("a triangle that recovers its winding after a collapse is unsafe", () => {
  const start = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
  // Both axes cross zero, either together or one at a time.
  for (const y of [-1, -3])
    assert.equal(inspectSkirtStep([0, 1, 2], start, Float64Array.of(0, 0, 0, -1, 0, 0, 0, y, 0)), 0);
  // A quarter turn in the plane preserves a positive area throughout.
  assert.equal(inspectSkirtStep([0, 1, 2], start, Float64Array.of(0, 0, 0, 0, 1, 0, -1, 0, 0)), null);
});

test("returning to the start cannot hide an intervening cloth crossing or thickness violation", () => {
  function layers(z: number): Float64Array {
    return Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, z, 1, 0, z, 0, 1, z);
  }
  for (const z of [-0.002, 0.0009, 0.0011]) {
    const start = layers(0.002);
    const sweep = prepareSkirtSweep([0, 1, 2, 3, 4, 5], start, 0.001);
    const rollback = start.slice();
    const clear = layers(0.0015);
    assert.equal(sweep(clear, false, rollback), undefined);
    assert.equal(sweep(layers(z), false, rollback), undefined);
    const failure = sweep(start, true, rollback);
    if (z > 0.001) assert.equal(failure, undefined);
    else {
      assert.ok(failure && !failure.success && failure.value?.first?.pair === "self");
      assert.deepEqual(rollback, clear);
      assert.equal(sweep(start, true, rollback), undefined);
    }
  }
});

test("a dart can fold past a radial tangent without turning the material inside out", () => {
  const front = { waist: 0.17, hip: 0.26, centre: 0.085, depth: 0.1 };
  const back = { waist: 0.175, hip: 0.255, centre: 0.085, depth: 0.12 };
  const fabric = { id: "fold", density: input.density, thickness: 0.001,
    warp: 800, weft: 400, shear: 50, bending: 0.00001, damping: 0 };
  const { steps, iterations, speed, stretch } = settings;
  for (const [length, spacing, folded] of [[0.35, 0.08, false], [0.35, 0.06, true],
    [0.4, 0.08, true], [0.4, 0.06, true]] as const) {
    const cut = admitted(Skirt.draft({ ...input, frontLeft: front, frontRight: front,
      backLeft: back, backRight: back, length, flare: 0.035, spacing }));
    const fit = admitted(Skirt.fit(cut, hanger, { steps, iterations, speed, stretch, fabric }));
    assert.equal(inspectSkirt(cut.topology, fit.positions) !== null, folded);
    assert.ok(fit.balance && fit.balance.acceleration <= speed * Math.sqrt(9.80665 / length));
    assert.ok(fit.speed <= speed && fit.stretch <= stretch && fit.seamResidual === 0);
    assert.ok(nclose(fit.reaction, fit.mass * 9.80665, fit.mass * fit.balance.acceleration));
  }
});

test("one fabric law drives the sewn cut and its held load", () => {
  const cut = admitted(Skirt.draft(input));
  const { steps, iterations, speed, stretch } = settings;
  // Synthetic stiffnesses isolate one yarn modulus at equal mass.
  const fabric = { id: "control", density: input.density, thickness: 0.001,
    warp: 400, weft: 400, shear: 50, bending: 0.0002, damping: 0 };
  const limits = { steps, iterations, speed, stretch };
  const soft = admitted(Skirt.fit(cut, hanger, { ...limits, fabric }));
  const stiff = admitted(Skirt.fit(cut, hanger, { ...limits, fabric: { ...fabric, warp: 800 } }));
  assert.equal(stiff.mass, soft.mass);
  assert.ok(stiff.hemHeight > soft.hemHeight);
  for (const fit of [soft, stiff]) {
    const drift: number = speed * Math.sqrt(9.80665 / input.length);
    assert.ok(fit.balance && fit.balance.acceleration <= drift);
    assert.ok(fit.balance.force <= fit.mass * drift);
    assert.ok(nclose(fit.reaction, fit.mass * 9.80665, fit.mass * drift));
    assert.ok(fit.stretch <= stretch && fit.seamResidual === 0);
  }
  assert.ok(!Skirt.fit(cut, hanger, { ...limits, fabric: { ...fabric, density: 0.21 } }).success);
  assert.ok(!Skirt.fit(cut, hanger, { ...settings, fabric }).success);
  const snapshot = soft.positions.slice();
  const duration = 1 / 240;
  const translation = { x: 0.0001, y: 0, z: 0 };
  const velocity = new Float64Array(snapshot.length);
  const step = { duration, translation, velocity };
  const motion = admitted(Skirt.advance(cut, soft, hanger, { ...limits, fabric }, step));
  const hem = cut.topology.rims[1]!.particles[0]!;
  assert.ok(nclose(motion.fit.positions[0]! - snapshot[0]!, translation.x, 1e-14));
  assert.ok(Math.abs(motion.fit.positions[3*hem]! - snapshot[3*hem]!) < translation.x);
  assert.ok(motion.residual <= speed && motion.fit.seamResidual === 0);
  assert.deepEqual(soft.positions, snapshot);
  assert.ok(velocity.every((v) => v === 0));
  // Gravity and band forces account for all vertical momentum change.
  const momentum = cut.topology.masses.reduce((sum, m, i) => sum + m * motion.velocity[3*i+1]!, 0);
  assert.ok(nclose(momentum / duration, motion.fit.reaction - motion.fit.mass * 9.80665,
    soft.mass * speed / Math.sqrt(input.length / 9.80665)));
  for (const second of [0, -duration, Infinity])
    assert.ok(!Skirt.advance(cut, soft, hanger, { ...limits, fabric }, { ...step, duration: second }).success);
  const carried = admitted(Skirt.advance(cut, soft, hanger, { ...limits, fabric }, {
    ...step, velocity: velocity.map((_, i) => i % 3 ? 0 : translation.x / duration),
  }));
  assert.ok(nclose(carried.fit.positions[3*hem]! - snapshot[3*hem]!, translation.x, 1e-9));
  assert.deepEqual(soft.positions, snapshot);
});

test("a sheared face with two fixed corners projects to its principal stretch ellipse", () => {
  const project = prepareSkirtLimit({
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    indices: [0, 1, 2], particles: [0, 1, 2], masses: [1, 1, 1],
    panels: ["panel", "panel", "panel"], seams: [], rims: [],
  }, 2, settings.stretch);
  const squared = (1 + settings.stretch) ** 2;
  for (const shear of [-0.2, 0.1, 0.2]) {
    const p = Float64Array.of(0, 0, 0, 1, 0, 0, shear, 1, 0);
    const reaction = project(p, Float64Array.of(0, 0, 1), () => true, settings.iterations);
    assert.deepEqual(Array.from(p.slice(0, 6)), [0, 0, 0, 1, 0, 0]);
    const x = p[6]!;
    const y = p[7]!;
    // det(L I - F^T F) >= 0 with F = [[1,x],[0,y]] describes the
    // exact feasible ellipse. At the closest point the correction is
    // normal to this ellipse, independent of the spectral decomposition.
    const slack = (squared - 1) * (squared - y*y) - squared*x*x;
    assert.ok(slack >= 0);
    if (shear === 0.1) assert.ok(x === shear && y === 1);
    else {
      assert.ok(slack < 1e-12);
      assert.ok(nclose((shear-x)*(squared-1)*y, (1-y)*squared*x, 1e-12));
    }
    for (let k = 0; k < 3; ++k)
      assert.ok(nclose(reaction.loads[k]! + reaction.loads[3+k]! + reaction.loads[6+k]!, 0, 1e-12));
  }
});

test("a fixed waist contact neither suppresses a free reaction nor moves a prescribed pin", () => {
  const plane = { x: 0, y: 1, z: 0, offset: 0, corners: [0, 1, 2] };
  const inverse = Float64Array.of(0, 1, 1);
  const solve = prepareSkirtProjection(3, 1, [
    { ...plane, weights: [1, 0, 0] }, { ...plane, weights: [0, 0.5, 0.5] },
  ], 0, 0, inverse);
  const sample = Float64Array.of(0, 0, 0, 1, -1, 0, 0, -1, 1);
  const initial = sample.slice();
  assert.ok(solve(sample));
  assert.equal(sample[1], 0);
  assert.ok(nclose(sample[4]!, 0, 1e-14) && nclose(sample[7]!, 0, 1e-14));
  // A repeated projection must still verify the supplied witness.
  const repeated = initial.slice();
  assert.equal(solve(repeated, initial), false);
  assert.deepEqual(repeated, sample);
  // A metric change redistributes exactly the same required correction
  // in proportion to inverse mass, even when every slack is unchanged.
  inverse[1] = 3;
  const changed = initial.slice();
  assert.ok(solve(changed));
  assert.ok(nclose(changed[4]!, 0.5, 1e-14) && nclose(changed[7]!, -0.5, 1e-14));
  sample[1] = -0.001;
  assert.equal(solve(sample), null);
  assert.equal(sample[1], -0.001);
});

test("sparse edits preserve independent contacts under a dense skin query", () => {
  // Match the counts observed on a fitted 40 mm cut. Parallel planes
  // provide an independent solution for every position. This exercises
  // the measured working set without preparing a second human rig.
  const columns = 40;
  const count = 720;
  const active = 513;
  const near = 8144;
  const fixed = 1529;
  const travel = hanger.clearance / settings.iterations;
  const planes: ISkirtPlane[] = Array.from({ length: 122497 }, (_, i) => {
    const j = i - fixed;
    const vertex = j < 0 ? i % columns : columns + j % (count - columns);
    const offset = j < active ? 0 : j < near ? -travel / 2 : -10 * travel;
    return { x: 0, y: 1, z: 0, offset, corners: [vertex], weights: [1] };
  });
  const project = prepareSkirtProjection(count, columns, planes, 0, 0, new Float64Array(count).fill(1), travel);
  const initial = new Float64Array(3 * count);
  for (let i = columns; i < count; ++i) initial[3*i+1] = -travel / 8;
  for (let pass = 0; pass < settings.iterations; ++pass) {
    const q = initial.slice();
    for (let k = 0; k < 8; ++k) q[3*(columns + 8*pass + k)+1] = travel / 8;
    const expected = q.slice();
    for (let i = columns; i < columns + active; ++i)
      expected[3*i+1] = Math.max(0, expected[3*i+1]!);
    assert.ok(project(q));
    assert.deepEqual(q, expected);
  }
});

test("a correction can activate a distant plane within the same projection", () => {
  const point = { corners: [0], weights: [1] as const, z: 0 };
  const d: number = Math.SQRT1_2;
  const project = prepareSkirtProjection(1, 0, [
    { ...point, x: 1, y: 0, offset: 1 },
    { ...point, x: -d, y: d, offset: -d / 2 },
  ], 0, 1e-14, Float64Array.of(1), 0.1);
  for (const p of [Float64Array.of(0, 0, 0), Float64Array.of(1, 2, 0), Float64Array.of(0, 0, 0)]) {
    const expected: number = Math.max(0.5, p[1]!);
    assert.ok(project(p));
    assert.ok(nclose(p[0]!, 1, 1e-14) && nclose(p[1]!, expected, 1e-14));
  }
});

test("a frozen contact on two edges is insensitive to motion of either opposite corner", () => {
  const indices = [0, 1, 2];
  const edge = { face: 0, weights: [0.5, 0.5, 0] as const };
  const witness = { cloth: edge, wearer: edge, gap: 0, normal: { x: 0, y: 1, z: 0 } };
  const { waist, clearance } = hanger;
  for (const tilt of [-64, 0, 64]) {
    const dy = tilt * Number.EPSILON;
    const skin = { indices, joints: {},
      positions: [-1, 1, 0, 1, 1, 0, 0, 1+dy, 1] };
    const cloth = Float64Array.of(0, clearance, -1, 0, clearance, 1, -1, clearance-dy, 0);
    const planes = skirtSkinPlanes([witness], indices, waist, skin);
    assert.equal(skirtGap(planes, cloth), clearance);
  }
});

test("only compressive normal loads at skin points can support a free triangle", () => {
  const cut = admitted(Skirt.draft(input));
  const ids: number[] = cut.topology.rims[1]!.particles.slice(0, 3);
  const weights = [0.25, 0.25, 0.5] as const;
  const point = { face: 0, weights };
  const contacts = [{ cloth: point, wearer: point, gap: 0, normal: { x: 0, y: 1, z: 0 } }];
  function recover(force: number, lateral: number): Skirt.ISkinBalance {
    const residual: Float64Array = new Float64Array(3 * cut.topology.masses.length);
    for (const [k, id] of ids.entries()) {
      residual[3 * id] = lateral * weights[k]!;
      residual[3 * id + 1] = force * weights[k]!;
    }
    const positions = new Float64Array(residual.length);
    positions[3 * ids[1]!] = 2;
    positions[3 * ids[2]! + 2] = -1;
    return checkSkirtSupport(cut, { ...settings, measurePressure: true },
      ids, residual, contacts, 0, positions);
  }
  const loaded = recover(2, 0);
  assert.equal(loaded.status, "balanced");
  assert.ok(nclose(loaded.vertical, 2, 1e-14));
  // The triangle spans one square metre. Its last corner receives
  // half the two-newton load over one third of this area.
  assert.ok(loaded.pressure);
  assert.equal(loaded.pressure.particle, ids[2]);
  assert.ok(nclose(loaded.pressure.force, 2, 1e-14));
  assert.ok(nclose(loaded.pressure.area, 1, 1e-14));
  assert.ok(nclose(loaded.pressure.mean, 2, 1e-14));
  assert.ok(nclose(loaded.pressure.peak, 3, 1e-14));
  assert.equal(recover(0, 0).pressure, undefined);
  assert.equal(recover(2, 0.1).pressure, undefined);
  assert.equal(recover(-2, 0).status, "unresolved");
  assert.equal(recover(2, 0.1).status, "unresolved");
});

test("sliding contact opposes relative travel and dissipates only its tangential work", () => {
  const cut = admitted(Skirt.draft(input));
  const ids = cut.topology.rims[1]!.particles.slice(0, 3);
  const weights = [0.25, 0.25, 0.5] as const;
  const point = { face: 0, weights };
  const contacts = [{ cloth: point, wearer: point, gap: 0, normal: { x: 0, y: 1, z: 0 } }];
  const from: IAutoMovieGarmentWearer = {
    positions: [0, 0, 0, 2, 0, 0, 0, 0, -1], indices: [0, 1, 2], joints: {},
  };
  const start = new Float64Array(3 * cut.topology.masses.length);
  start[3 * ids[1]!] = 2;
  start[3 * ids[2]! + 2] = -1;
  // A 2 N normal force at coefficient 1/4 permits 1/2 N at full
  // slip. At half the transition speed the smooth law gives 3/8 N.
  for (const [travel, force] of [[1/16, 0.5], [-1/16, -0.5], [1/64, 0.375], [0, 0]] as const) {
    const end = start.map((v, i) => i % 3 === 0 ? v + 0.25 : v);
    const to = { ...from, positions: Float64Array.from(from.positions,
      (v, i) => i % 3 === 0 ? v + 0.25 + travel : v) };
    const gradient = new Float64Array(start.length);
    const law = { gradient, start, from, to, distance: 1/32, coefficient: 0.25 };
    const loads = new Float64Array(start.length);
    for (const [k, id] of ids.entries()) {
      loads[3 * id] = force * weights[k]!;
      loads[3 * id + 1] = 2 * weights[k]!;
    }
    function solve() {
      return checkSkirtSupport(cut, { ...settings, measurePressure: true },
        ids, loads.map((v, i) => v + gradient[i]!), contacts, 0, end, law);
    }
    for (const result of [solve(), solve()]) {
      assert.equal(result.status, "balanced");
      assert.ok(nclose(result.vertical, 2, 1e-14));
      assert.ok(result.pressure && nclose(result.pressure.force, 2, 1e-14));
      assert.ok(result.dissipation !== undefined && nclose(result.dissipation, force * travel, 1e-14));
    }
    for (const [k, id] of ids.entries()) {
      assert.ok(nclose(gradient[3 * id]!, -force * weights[k]!, 1e-14));
      loads[3 * id]! *= -1;
    }
    if (force !== 0) assert.equal(solve().status, "unresolved");
  }
});

test("wearing and removing the same item preserves its cut and earlier pose", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const original: string = JSON.stringify(cut);
  const before: Skirt.IFit = admitted(Skirt.fit(cut, hanger, settings));
  const copy: Float64Array = before.positions.slice();
  const worn: Skirt.IFit = admitted(Skirt.fit(cut, { ...hanger, wearer: wearer(0.014) }, settings));
  assert.ok(worn.clearance !== null && worn.clearance >= hanger.clearance);
  assert.ok(worn.contactReaction > 0);
  // This convex envelope bridges the skin. The estimated load on the
  // envelope alone cannot be attributed to the physical wearer.
  assert.equal(worn.skin?.status, "unresolved");
  assert.equal(worn.skin?.contacts, 0);
  assert.equal(worn.skin?.vertical, 0);
  assert.ok(nclose(worn.reaction + worn.contactReaction, 0.1016 * 9.80665, 0.01));
  const read: AutoMovieCoreGarmentSurface.Read =
    admitted(AutoMovieCoreGarmentSurface.prepare("skirt", worn.topology));
  const surface: IAutoMovieSoftBodySurface = read(Array.from(worn.positions), worn.steps);
  for (const seam of worn.topology.seams)
    for (const [j, a] of seam.a.entries()) {
      const b: number = seam.b[j]!;
      for (let k: number = 0; k < 3; ++k)
        assert.ok(nclose(surface.mesh.positions[3 * a + k]!, surface.mesh.positions[3 * b + k]!, 1e-14));
    }
  // An inscribed circle in each 48-gon is an independent lower limit at
  // the body's widest section. Intersect actual cloth edges with the hip.
  const { indices, positions } = surface.mesh;
  assert.ok(indices !== null, "The sewn skirt must publish indexed triangles.");
  let crossings: number = 0;
  for (let j: number = 0; j < indices.length; ++j) {
    const a: number = 3 * indices[j]!;
    const b: number = 3 * indices[j % 3 === 2 ? j - 2 : j + 1]!;
    if ((positions[a + 1]! > 0.8) === (positions[b + 1]! > 0.8)) continue;
    const t: number = (0.8 - positions[a + 1]!) / (positions[b + 1]! - positions[a + 1]!);
    const x: number = positions[a]! * (1 - t) + positions[b]! * t;
    const z: number = positions[a + 2]! * (1 - t) + positions[b + 2]! * t;
    assert.ok(Math.hypot(x - 0.014, z) >= 0.143 * Math.cos(Math.PI / 48) + hanger.clearance);
    ++crossings;
  }
  assert.ok(crossings > 0);
  assert.ok(worn.positions.some((x: number, i: number): boolean => Math.abs(x - copy[i]!) > 0.002));
  assert.equal(JSON.stringify(cut), original);
  const removed: Skirt.IFit = admitted(Skirt.fit(cut, hanger, settings));
  for (const [i, x] of copy.entries()) {
    assert.ok(nclose(before.positions[i]!, x, 1e-14));
    assert.ok(nclose(removed.positions[i]!, x, 1e-14));
  }
});

test("a foot below the longest stretched meridian cannot prop up the hem", () => {
  const cut = admitted(Skirt.draft(input));
  const body = wearer(0);
  const standing = admitted(Skirt.fit(cut, { ...hanger, wearer: body }, settings));
  const positions: number[] = Array.from(body.positions);
  const indices: number[] = Array.from(body.indices);
  const first: number = positions.length / 3;
  for (let i: number = 0; i < 48; ++i) {
    const a: number = first + i;
    const b: number = first + (i + 1) % 48;
    positions.push(positions[3 * (a - 48)]!, 0.05, positions[3 * (a - 48) + 2]! + 0.18);
    indices.push(a - 48, a, b, a - 48, b, b - 48);
  }
  const extended = admitted(Skirt.fit(cut, { ...hanger, wearer: { ...body, positions, indices } }, settings));
  assert.deepEqual(extended.positions, standing.positions);
  assert.equal(extended.contactReaction, standing.contactReaction);
  assert.equal(extended.reaction, standing.reaction);
});

for (const vertical of [false, true])
  test("resolve actual frictionless support on " + (vertical ? "a vertical waist" : "a tapered waist"), () => {
    const cut = admitted(Skirt.draft(input));
    const body = wearer(0.014, 0.103, 1, vertical);
    const cloth: Skirt.ISpringCloth = { ...settings, thickness: 0.001 };
    const worn = admitted(Skirt.wear(cut, { ...hanger, wearer: body }, cloth));
    assert.ok(worn.skin && worn.skin.status === "balanced" && worn.skin.contacts > 0);
    const acceleration: number = settings.speed / Math.sqrt(input.length / 9.80665);
    assert.ok(worn.skin.acceleration <= acceleration);
    assert.ok(worn.skin.vertical > 0 && worn.steps <= settings.steps);
    assert.ok(worn.skin.nearest !== null && worn.skin.nearest > hanger.clearance);
    assert.ok(worn.clearance !== null && worn.clearance >= hanger.clearance);
    assert.ok(worn.stretch <= settings.stretch && worn.seamResidual === 0);
    assert.ok(nclose(worn.skin.vertical + worn.reaction, worn.mass * 9.80665, worn.mass * acceleration));
    // A budget sufficient only for the envelope cannot publish it as skin contact.
    const initial = admitted(Skirt.fit(cut, { ...hanger, wearer: body }, settings));
    assert.ok(!Skirt.wear(cut, { ...hanger, wearer: body }, { ...cloth, steps: initial.steps }).success);
    assert.ok(!Skirt.wear(cut, { ...hanger, wearer: body }, { ...cloth, thickness: 0 }).success);
  });

test("the skin and prescribed band share the weight of an orthotropic skirt", () => {
  const cut = admitted(Skirt.draft(input));
  const { steps, iterations, speed, stretch } = settings;
  const fabric = { id: "control", density: input.density, thickness: 0.001,
    warp: 800, weft: 400, shear: 50, bending: 0.00001, damping: 0 };
  const worn = admitted(Skirt.wear(cut, { ...hanger, wearer: wearer(0.014) },
    { steps, iterations, speed, stretch, fabric }));
  const { masses, rims } = cut.topology;
  // Put the pins last and reverse every physical index. The same
  // equilibrium must survive a change of particle order and back.
  const reverse = (v: number): number => masses.length - 1 - v;
  const topology = {
    ...cut.topology, particles: cut.topology.particles.map(reverse), masses: [...masses].reverse(),
    rims: rims.map((rim) => ({ ...rim, particles: rim.particles.map(reverse) })),
  };
  const placed = worn.positions.map((_, i) => worn.positions[3 * reverse(Math.floor(i/3)) + i%3]!);
  const controls: Equilibrium.IRequest = {
    topology, pattern: cut.pattern, fabric, positions: placed, pins: topology.rims[0]!.particles,
    origin: hanger.waist, wearer: wearer(0.014), clearance: hanger.clearance, length: input.length,
    speed, steps, iterations, stretch,
  };
  const settled = Equilibrium.settle(controls);
  if (!settled.success) assert.fail(JSON.stringify(settled.errors));
  assert.ok(settled.value.speed <= speed);
  for (const v of controls.pins)
    assert.deepEqual(settled.value.positions.slice(3*v, 3*v+3), placed.slice(3*v, 3*v+3));
  assert.ok(settled.value.positions.every((v, i) => nclose(v, placed[i]!, speed * Math.sqrt(input.length / 9.80665))));
  assert.ok(!Equilibrium.settle({ ...controls, pins: [0, 0] }).success);
  assert.ok(!Equilibrium.settle({ ...controls, stretch: 0.07 }).success);
  const material = AutoMovieCoreGarmentFabric.prepare(cut.topology, cut.pattern, fabric);
  assert.ok(material.success);
  const sheet = material.value.potential();
  // Virtual work at the pins, independently of the constraint multipliers.
  function energy(lift: number): number {
    const p: Float64Array = worn.positions.slice();
    let work: number = 0;
    for (const i of rims[0]!.particles) {
      p[3*i+1]! += lift;
      work += lift * masses[i]! * 9.80665;
    }
    const value = sheet.energy(p);
    assert.ok(value.success);
    return value.value.membrane + value.value.bending + work;
  }
  const h: number = 1e-7;
  const upward: number = (energy(h) - energy(-h)) / (2*h);
  assert.ok(nclose(upward, worn.reaction, 1e-7));
  assert.ok(worn.skin.vertical > 0 && worn.skin.contacts > 0);
  assert.ok(nclose(upward + worn.skin.vertical, worn.mass * 9.80665,
    worn.mass * speed / Math.sqrt(input.length / 9.80665)));
  // The measured fit is balanced, but its tensile extension exceeds 7%.
  // A more restrictive acceptance limit cannot change the material law.
  assert.ok(worn.stretch > 0.07 && worn.stretch <= stretch);
  const refused = Skirt.wear(cut, { ...hanger, wearer: wearer(0.014) },
    { steps, iterations, speed, stretch: 0.07, fabric });
  assert.ok(!refused.success && refused.errors.some((error) => error.path === "stretch"));
  const evidence = refused.errors.find((error) => error.path === "stretch")?.value;
  assert.ok(evidence && typeof evidence === "object" && "strain" in evidence &&
    "stretch" in evidence && typeof evidence.stretch === "number");
  const { strain } = evidence;
  assert.ok(strain && typeof strain === "object" && "faces" in strain && "required" in strain);
  assert.ok(Array.isArray(strain.faces) && strain.faces.length === 2);
  // A directional extension cannot exceed the maximum over all in-plane directions.
  for (const face of strain.faces) {
    assert.ok(Number.isFinite(face.principal) && face.principal >= 1 + evidence.stretch);
    const product = face.warp * face.weft;
    assert.ok(nclose(face.area, product * Math.cos(face.shear), 1e-12));
    assert.ok(nclose(face.coupling, product * Math.sin(face.shear), 1e-12));
  }
  // Recover the full sheet independently from the measured yarn lengths
  // and angle. Rotate the warp onto +X. For this triangular matrix the
  // sum and difference of its singular values are two planar lengths.
  const { indices, particles } = cut.topology;
  const points = masses.map((_, i) => ({
    x: worn.positions[3*i]!, y: worn.positions[3*i+1]!, z: worn.positions[3*i+2]!,
  }));
  const normals = Array.from({ length: indices.length / 3 }, (_, i) => {
    const point = points[particles[indices[3*i]!]!]!;
    return { x: point.x, y: 0, z: point.z };
  });
  const measured = material.value.measure(points, normals);
  assert.ok(measured.success);
  const lengths = measured.value.metrics.map(({ warp, weft, shear }) => {
    const x: number = weft * Math.sin(shear);
    const y: number = weft * Math.cos(shear);
    return {
      warp, weft, positiveBias: Math.hypot(warp+x, y) / Math.SQRT2,
      negativeBias: Math.hypot(warp-x, y) / Math.SQRT2,
      principal: (Math.hypot(warp+y, x) + Math.hypot(warp-y, x)) / 2,
    };
  });
  const principal: number = Math.max(...lengths.map((entry) => entry.principal)) - 1;
  assert.ok(principal <= stretch && nclose(worn.stretch, principal, 1e-12));
  assert.ok("peak" in strain && strain.peak && typeof strain.peak === "object");
  assert.ok("principal" in strain.peak && strain.peak.principal && typeof strain.peak.principal === "object");
  const high = strain.peak.principal;
  assert.ok("ratio" in high && typeof high.ratio === "number" && high.ratio >= 1 + evidence.stretch);
  // The two limits can change the initial reach bound. Compare the two
  // measurement methods on exactly the same delivered positions.
  const { edge } = measureSkirtExtension(worn.positions, skirtEdges(cut.topology));
  const same = inspectSkirtStrain(cut, hanger.waist, { potential: sheet }, worn.positions, edge);
  assert.ok(same);
  for (const axis of ["warp", "weft", "positiveBias", "negativeBias", "principal"] as const) {
    const witness = same.peak[axis];
    assert.ok(nclose(witness.ratio, lengths[witness.face]![axis], 1e-12));
    assert.ok(nclose(witness.ratio, Math.max(...lengths.map((entry) => entry[axis])), 1e-12));
  }
  assert.ok(Array.isArray(strain.required) && strain.required.length === 2);
  // The free corner on this diagonal hangs clear of the skin. The pin
  // transmits the load even when the final extension disqualifies the fit.
  const [free, pin] = strain.required;
  assert.ok(!free.pin && pin.pin);
  assert.ok(Math.hypot(free.x, free.y, free.z) <=
    masses[free.vertex]! * speed / Math.sqrt(input.length / 9.80665));
  assert.ok(pin.y > 0);
});

test("unloaded vertical yarns retain gravity when a descent step rounds away", () => {
  const cut = admitted(Skirt.draft(input));
  const { masses, rims } = cut.topology;
  const columns: number = rims[0]!.particles.length;
  const p: Float64Array = new Float64Array(3 * masses.length);
  const stiffness: number = 1e20;
  const springs: ISkirtEnergy["springs"][number][] = [];
  for (let j: number = 0; j < masses.length; ++j) {
    const row: number = Math.floor(j / columns);
    const angle: number = 2 * Math.PI * (j % columns) / columns;
    p[3*j] = 0.1 * Math.cos(angle);
    p[3*j+1] = -cut.drops[row]!;
    p[3*j+2] = -0.1 * Math.sin(angle);
    if (row)
      springs.push({ a: 3 * (j - columns), b: 3 * j,
        rest: cut.drops[row]! - cut.drops[row - 1]!, stiffness });
  }
  // Each free point touches at most two springs. Their diagonal bound
  // makes a gravity step smaller than one coordinate ulp.
  const inverse: Float64Array = new Float64Array(masses.length).fill(1 / (4 * stiffness));
  const law: ISkirtEnergy = { ...settings, steps: 1, iterations: 1, springs, inverse };
  const guide: ISkirtPlane = { x: 0, y: 0, z: -1, offset: -hanger.clearance, corners: [columns] };
  for (const planes of [[], [guide]]) {
    const result: ReturnType<typeof equilibrateSkirt> = equilibrateSkirt(cut, hanger, law, p.slice(), columns, planes, 0);
    assert.ok(!result.success);
    const value: unknown = result.errors.find((e) => e.path === "steps")?.value;
    assert.ok(value && typeof value === "object" && "drift" in value && typeof value.drift === "number");
    // The guide carries no vertical load. At rest length gravity
    // alone gives a speed increment of g sqrt(L/g).
    assert.ok(nclose(value.drift, Math.sqrt(input.length * 9.80665), 1e-14));
  }
});

test("an oval hip can settle without pushing a fold through its outward winding", () => {
  const cut = admitted(Skirt.draft(input));
  const support = { ...hanger, wearer: wearer(0.014, 0.103, 1.12) };
  const { steps, iterations, speed, stretch } = settings;
  const fabric = { id: "control", density: input.density, thickness: 0.001,
    warp: 800, weft: 400, shear: 50, bending: 0.00001, damping: 0 };
  // Both initial arrangements reach distinct equilibria. The total
  // budget must cover their comparison, even if each fits by itself.
  const budget: number = 550;
  const short = Skirt.wear(cut, support, { steps: budget, iterations, speed, stretch, fabric });
  assert.ok(!short.success && short.value === null);
  const evidence = short.errors.find((error) => error.path === "steps")?.value;
  assert.partialDeepStrictEqual(evidence, { budget, spent: budget });
  const fit = admitted(Skirt.wear(cut, support, { steps, iterations, speed, stretch, fabric }));
  assert.ok(fit.steps <= steps && fit.stretch <= stretch && fit.speed <= speed);
  assert.ok(fit.skin.contacts > 0);
  assert.ok(fit.skin.nearest !== null && fit.skin.nearest >= support.clearance);
  assert.ok(nclose(fit.reaction + fit.skin.vertical, fit.mass * 9.80665,
    fit.mass * speed / Math.sqrt(input.length / 9.80665)));
  // A common rigid displacement changes neither the contact manifold
  // nor the inertial response. Certify both the rest and carried chords.
  const duration = 1 / 240;
  const cfg = { steps, iterations, speed, stretch, fabric };
  for (const x of [0, 0.00001]) {
    const velocity = fit.positions.map((_, i) => i % 3 === 0 ? x / duration : 0);
    const end = Float64Array.from(support.wearer.positions, (v, i) => i % 3 === 0 ? v + x : v);
    const step = { duration, velocity, translation: { x, y: 0, z: 0 }, wearer: { ...support.wearer, positions: end } };
    const response = admitted(Skirt.advance(cut, fit, support, cfg, step));
    assert.ok(response.fit.skin?.status === "balanced" && response.residual <= speed);
    assert.ok(response.fit.positions.every((v, i) => nclose(v, fit.positions[i]! + velocity[i]! * duration, 1e-13)));
    const friction = { coefficient: 0.25, speed: 0.01, source: "synthetic control" };
    const carried = admitted(Skirt.advance(cut, fit, support, cfg, { ...step, friction }));
    assert.ok(carried.fit.skin?.status === "balanced" && carried.fit.skin.dissipation !== undefined);
    assert.ok(nclose(carried.fit.skin.dissipation, 0, 1e-13));
    for (const invalid of [{ source: " " }, { speed: 0 }, { coefficient: -1 }, { speed: Infinity }])
      assert.ok(!Skirt.advance(cut, fit, support, cfg, { ...step, friction: { ...friction, ...invalid } }).success);
    assert.ok(!Skirt.advance(cut, fit, support, {
      ...cfg, inextensible: { limit: stretch, source: " " },
    }, step).success);
  }
});

test("an exhausted skin correction distinguishes the last local fit from the global budget", () => {
  const cut = admitted(Skirt.draft(input));
  const { iterations, speed, stretch } = settings;
  // The tapered control reaches local equilibrium with a remaining gap
  // deficit before it has time to settle against the updated witnesses.
  const result = Skirt.wear(cut, { ...hanger, wearer: wearer(0.014) }, {
    iterations, speed, stretch, steps: 235,
    fabric: { id: "control", density: input.density, thickness: 0.001,
      warp: 800, weft: 400, shear: 50, bending: 0.00001, damping: 0 },
  });
  assert.ok(!result.success && result.value === null);
  const evidence = result.errors.find((error) => error.path === "steps")?.value;
  assert.ok(evidence && typeof evidence === "object" && "last" in evidence && "local" in evidence);
  assert.partialDeepStrictEqual(evidence, { budget: 235, spent: 235 });
  const { last, local } = evidence;
  assert.ok(last && typeof last === "object" && local && typeof local === "object");
  assert.ok("iteration" in last && typeof last.iteration === "number" &&
    "steps" in local && typeof local.steps === "number" && last.iteration + local.steps === 235);
  assert.ok("speed" in last && typeof last.speed === "number" && last.speed <= speed);
  assert.ok("gap" in last && typeof last.gap === "number" && last.gap < 0);
  assert.ok("active" in last && typeof last.active === "number" && last.active > 0);
  assert.ok("stretch" in last && typeof last.stretch === "number" && last.stretch <= stretch);
  assert.ok("strain" in last && last.strain && typeof last.strain === "object" &&
    "faces" in last.strain && Array.isArray(last.strain.faces) && last.strain.faces.length === 2);
  assert.ok("drift" in local && typeof local.drift === "number" && local.drift > speed);
});

test("the waistband follows the skin contour of an oval wearer", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const skin: IAutoMovieGarmentWearer = wearer(0, 0.103, 1.2);
  let visits: number = 0;
  const worn: Skirt.IFit = admitted(Skirt.fit(cut, { ...hanger,
    wearer: { ...skin, accepts: (): boolean => { ++visits; return true; } } }, settings));
  assert.equal(visits, skin.positions.length / 3);
  assert.ok(worn.clearance !== null && worn.clearance >= hanger.clearance);
  assert.ok(worn.stretch <= settings.stretch);
  assert.ok(worn.positions[2]! < 0.103);
});

test("a vertical waist above a wider hip keeps its own opening and support", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const fit: Skirt.IFit = admitted(Skirt.fit(cut, {
    ...hanger, wearer: wearer(0.014, 0.103, 1, true),
  }, settings));
  assert.ok(fit.clearance !== null && fit.clearance >= hanger.clearance);
  assert.ok(fit.stretch <= settings.stretch);
  assert.ok(fit.contactReaction > 0);
  assert.ok(nclose(fit.reaction + fit.contactReaction, fit.mass * 9.80665, 0.01));
});

test("a surface outside the sizing mask can still cross the delivered skirt", () => {
  const body = wearer(0);
  const count: number = body.positions.length / 3;
  const result = Skirt.fit(admitted(Skirt.draft(input)), { ...hanger, wearer: {
    ...body,
    positions: [...Array.from(body.positions), 0, 0.68, 0, 0.3, 0.68, 0, 0.3, 0.69, 0.02],
    indices: [...Array.from(body.indices), count, count+1, count+2],
    accepts: (v: number): boolean => v < count,
  } }, settings);
  assert.ok(!result.success && result.errors[0]!.path === "cloth");
});

test("the front seam and both side darts rotate with the wearer", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const body: IAutoMovieGarmentWearer = wearer(0, 0.103, 1.2);
  const original: Skirt.IFit = admitted(Skirt.fit(cut, { ...hanger, wearer: body }, settings));
  const positions: number[] = [];
  for (let i: number = 0; i < body.positions.length; i += 3)
    positions.push(body.positions[i + 2]!, body.positions[i + 1]!, -body.positions[i]!);
  const joints = { leftUpperLeg: { x: 0, y: 0.8, z: -0.08 }, rightUpperLeg: { x: 0, y: 0.8, z: 0.08 } };
  const turned: Skirt.IFit = admitted(Skirt.fit(cut, {
    ...hanger, wearer: { ...body, positions, joints },
  }, settings));
  for (const v of cut.topology.rims[0]!.particles) {
    assert.ok(nclose(turned.positions[3 * v]!, original.positions[3 * v + 2]!, 1e-12));
    assert.ok(nclose(turned.positions[3 * v + 2]!, -original.positions[3 * v]!, 1e-12));
  }
});

test("a shifted hip carries the entire settled skirt through a rigid placement", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const body: IAutoMovieGarmentWearer = wearer(0.014);
  const original: Skirt.IFit = admitted(Skirt.fit(cut, { ...hanger, wearer: body }, settings));
  // A 3-4-5 rotation and a translation exercise both horizontal components.
  function place(x: number, y: number, z: number) {
    return { x: 2 + 0.8 * x + 0.6 * z, y, z: -3 - 0.6 * x + 0.8 * z };
  }
  const positions: number[] = [];
  for (let i: number = 0; i < body.positions.length; i += 3) {
    const p = place(body.positions[i]!, body.positions[i + 1]!, body.positions[i + 2]!);
    positions.push(p.x, p.y, p.z);
  }
  const joints = { leftUpperLeg: place(0.08, 0.8, 0), rightUpperLeg: place(-0.08, 0.8, 0) };
  const turned: Skirt.IFit = admitted(Skirt.fit(cut, {
    ...hanger, waist: place(0, 1, 0), wearer: { ...body, positions, joints },
  }, settings));
  assert.ok(turned.clearance !== null && turned.clearance >= hanger.clearance);
  for (let i: number = 0; i < original.positions.length; i += 3) {
    const p = place(original.positions[i]!, original.positions[i + 1]!, original.positions[i + 2]!);
    // Compare the accumulated solver roundoff below a nanometre.
    assert.ok(nclose(turned.positions[i]!, p.x, 1e-9));
    assert.ok(nclose(turned.positions[i + 1]!, p.y, 1e-9));
    assert.ok(nclose(turned.positions[i + 2]!, p.z, 1e-9));
  }
});

test("refuse impossible support, inverted start, exhausted steps and invalid draft", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const wide: Skirt.Result<Skirt.IFit> = Skirt.fit(cut, { ...hanger, wearer: wearer(0, 0.18) }, settings);
  assert.ok(!wide.success && wide.errors[0]!.path === "waist");
  const initial: Float64Array = admitted(Skirt.fit(cut, hanger, settings)).positions;
  const i: number = cut.topology.rims[1]!.particles[0]! * 3;
  const swap: Float64Array = initial.slice(i, i + 3);
  initial.copyWithin(i, i + 3, i + 6);
  initial.set(swap, i + 3);
  const invalid: Skirt.Result<Skirt.IFit> = Skirt.fit(cut, hanger, { ...settings, initial });
  assert.ok(!invalid.success && invalid.errors[0]!.path === "initial.face");
  const far: Skirt.Result<Skirt.IFit> = Skirt.fit(cut, {
    ...hanger, waist: { ...hanger.waist, y: Number.MAX_VALUE },
  }, settings);
  assert.ok(!far.success);
  const short: Skirt.Result<Skirt.IFit> = Skirt.fit(cut, hanger, { ...settings, steps: 1 });
  assert.ok(!short.success && short.errors[0]!.path === "steps");
  const bad: Skirt.Result<Skirt.ICut> = Skirt.draft({ ...input, density: NaN,
    frontLeft: { ...input.frontLeft, centre: 0 }, backRight: { ...input.backRight, waist: 0.3 } });
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors.map((e): string => e.path), ["density", "frontLeft.centre", "backRight.hip"]);
});
