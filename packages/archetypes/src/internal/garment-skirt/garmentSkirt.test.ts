import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentSurface } from "@automovie/core";
import type {
  IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieSoftBodySurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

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

/** A stationary hip prominence, shifted independently of the waist. */
function wearer(shift: number, waist: number = 0.103, width: number = 1): IAutoMovieGarmentWearer {
  const positions: number[] = [];
  const indices: number[] = [];
  const sections: number[][] = [[1.05, waist, 0], [1, waist, 0], [0.8, 0.143, shift], [0.4, 0.1, 0]];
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
  const refined: Skirt.IFit = admitted(Skirt.fit(admitted(Skirt.draft({ ...input, spacing: 0.04 })),
    hanger, { ...settings, step: 1 / 240, steps: 1800 }));
  assert.ok(nclose(refined.reaction, fit.reaction, 0.01));
  assert.ok(nclose(refined.hemHeight, fit.hemHeight, 0.01));
});

test("wearing and removing the same item preserves its cut and earlier pose", () => {
  const cut: Skirt.ICut = admitted(Skirt.draft(input));
  const original: string = JSON.stringify(cut);
  const before: Skirt.IFit = admitted(Skirt.fit(cut, hanger, settings));
  const copy: Float64Array = before.positions.slice();
  const worn: Skirt.IFit = admitted(Skirt.fit(cut, { ...hanger, wearer: wearer(0.014) }, settings));
  assert.ok(worn.clearance !== null && worn.clearance >= hanger.clearance);
  assert.ok(worn.contactReaction > 0);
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
