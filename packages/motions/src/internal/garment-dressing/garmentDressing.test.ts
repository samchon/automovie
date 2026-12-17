import { AutoMovieArchetypeShirt as Shirt, AutoMovieArchetypeTrousers as Trousers } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentTopology, IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieMotionGarmentDressing as Dressing } from "../../garment/AutoMovieMotionGarmentDressing";
import { AutoMovieMotionGarmentPose as Pose } from "../../garment/AutoMovieMotionGarmentPose";

interface IItem {
  readonly topology: IAutoMovieGarmentTopology;
  readonly positions: Float64Array;
}

function garment(kind: Dressing.IParams["garment"]): IItem {
  if (kind === "shirt") {
    const left: Vector = { x: 1, y: 0, z: 0 };
    const right: Vector = { x: -1, y: 0, z: 0 };
    const quarters: Shirt.IQuarters = { frontLeft: 0.24, frontRight: 0.24, backLeft: 0.24, backRight: 0.24 };
    const ease: Shirt.IQuarters = { frontLeft: 0.02, frontRight: 0.02, backLeft: 0.02, backRight: 0.02 };
    const shirt: ReturnType<typeof Shirt.prepare> = Shirt.prepare({
      left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff: 0.28, passage: 0.22 },
      chest: quarters, chestEase: ease, hip: quarters, hipEase: ease, levels: [],
      allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
      hemHeight: 0.85, torso: 0.65, depth: 0.21, scoop: 0.04, frontDrop: 0.08, backDrop: 0.03,
      halfNeck: 0.09, placket: 0.025, band: 0.035, segments: 8, stations: [0.1, 0.3, 0.5], density: 0.16,
    }, { left: { upper: left, lower: left, elbow: 0.3 }, right: { upper: right, lower: right, elbow: 0.3 } });
    assert.ok(shirt.success, JSON.stringify(shirt.success ? [] : shirt.errors));
    return shirt.value;
  }
  const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.04, knee: 0.35, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.7 };
  const even = (value: number): Trousers.IQuarters =>
    ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  const trousers: ReturnType<typeof Trousers.prepare> = Trousers.prepare({
    waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
    rise: 0.32, depth: 0.17, band: 0.035, left: leg, right: leg, segments: 12, levels: [], darts: [],
    allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
  });
  assert.ok(trousers.success, JSON.stringify(trousers.success ? [] : trousers.errors));
  const seated: Trousers.IBend = { thigh: 90, shin: 0, offset: 0.102 };
  const fit: ReturnType<typeof trousers.value.fit> = trousers.value.fit({
    waist: { x: 0, y: 0.85, z: 0 }, left: seated, right: seated,
  });
  assert.ok(fit.success);
  return { topology: trousers.value.topology, positions: fit.value.positions };
}

function fixture(kind: Dressing.IParams["garment"]): Dressing.IParams {
  const { topology, positions } = garment(kind);
  const velocity: Vector = { x: 0, y: 0, z: 0.05 };
  function support(owner: Dressing.Owner, start: number, end: number, particle: number): Dressing.ISupport {
    return { owner, start, end, particle, read: (t: number): Dressing.IAnchor => ({
      point: { x: positions[3 * particle]!, y: positions[3 * particle + 1]!, z: positions[3 * particle + 2]! + 0.05 * t },
      velocity,
    }) };
  }
  const passages: Dressing.IPassage[] = [];
  for (const direction of ["enter", "remove"] as const)
    for (const side of ["left", "right"] as const) {
      const sign: number = side === "left" ? 1 : -1;
      const time: number = (direction === "enter" ? 3 : 8) + (side === "left" ? 0 : 1);
      passages.push({
        limb: kind === "shirt" ? `${side}Hand` : `${side}Foot`,
        opening: side + ".cuff", start: time - 0.5, time, end: time + 0.5, direction, radius: 0.03,
        centre(t: number): Vector {
          const travel: number = (t - time) * (direction === "enter" ? 0.4 : -0.4);
          return kind === "shirt"
            ? { x: sign * (0.8 + travel), y: 1.5 - 0.34 / (2 * Math.PI), z: 0.05 * t }
            : { x: sign * 0.102, y: 0.18 - travel, z: 0.35 + 0.05 * t };
        },
      });
    }
  return {
    item: "costume", material: "twill", garment: kind, topology, times: [0, 1, 4, 5, 6, 7, 10, 12],
    supports: [
      support("hanger", 0, 2, 0), support("grip", 1, 5.5, 1), support("wearer", 5, 7.5, 2),
      support("grip", 7, 11, 1), support("hanger", 10, 12, 0),
    ],
    dependencies: [], passages,
    read: (t: number): Dressing.IMaterial => ({
      item: "costume", material: "twill",
      positions: positions.map((x: number, i: number): number => i % 3 === 2 ? x + 0.05 * t : x),
      velocities: positions.map((_: number, i: number): number => i % 3 === 2 ? 0.05 : 0),
    }),
  };
}

describe("garmentDressing", () => {
  it("keeps accepted transfers independent of subsequent wardrobe edits", () => {
    const source: Dressing.IParams = fixture("shirt");
    const supports = source.supports.map((support: Dressing.ISupport) => ({ ...support }));
    const input = { ...source, supports };
    const prepared: ReturnType<typeof Dressing.prepare> = Dressing.prepare(input);
    assert.ok(prepared.success);
    supports[2]!.start = 5.25;
    assert.deepEqual(prepared.value.read(5)!.owners, ["grip", "wearer"]);
    input.material = "silk";
    assert.deepEqual(prepared.value.read(5.5)!.owners, ["wearer"]);
  });

  for (const kind of ["shirt", "trousers"] as const)
    it(`preserves the compiled ${kind} support through dressing and removal`, () => {
      const input: Dressing.IParams = fixture(kind);
      const entry: Dressing.IMaterial = input.read(0)!;
      let fits: number = 0;
      let checks: number = 0;
      const carried: ReturnType<typeof Pose.carry> = Pose.carry({
        subject: "wardrobe", item: input.item, material: input.material, cut: kind,
        topology: input.topology, shape: "linear",
        limit: { observations: input.topology.masses.length, bytes: (entry.positions.length + 1) * 8 },
        boundaries: input.supports.map(({ owner, start }) => ({
          time: start, support: owner, offset: { x: 0, y: 0, z: 0.05 * start },
        })).concat([{ time: 12, support: "hanger", offset: { x: 0, y: 0, z: 0.6 } }]),
        fit() {
          ++fits;
          return { success: true, value: entry };
        },
        check(start, end, a, b) {
          ++checks;
          assert.ok(nclose(b[2]! - a[2]!, (end.time - start.time) * 0.05, 1e-12));
          return { success: true, value: null };
        },
      });
      if (!carried.success) assert.fail(JSON.stringify(carried.errors));
      const dressed: ReturnType<typeof Dressing.prepare> = Dressing.prepare({ ...input, read: carried.value.read });
      if (!dressed.success) assert.fail(JSON.stringify(dressed.errors));
      for (const t of [12, 5, 4.999, 7.5, 0, 10, 1, 5]) {
        const frame: Dressing.IFrame = dressed.value.read(t)!;
        const expected: Dressing.IMaterial = input.read(t)!;
        const mesh = carried.value.sample(t)!.surface.mesh;
        for (const [i, particle] of input.topology.particles.entries()) {
          assert.ok(nclose(mesh.positions[3 * i + 2]!, expected.positions[3 * particle + 2]!, 1e-12));
          assert.ok(nclose(frame.positions[3 * particle + 2]!, mesh.positions[3 * i + 2]!, 1e-12));
          assert.ok(nclose(frame.velocities[3 * particle + 2]!, 0.05, 1e-12));
        }
      }
      assert.equal(fits, 1);
      assert.equal(checks, input.supports.length);
    });

  it("refuses a mismatched contact velocity at take-up and never queries a later support", () => {
    const params: Dressing.IParams = fixture("trousers");
    let latest: number = 0;
    const result: ReturnType<typeof Dressing.prepare> = Dressing.prepare({
      ...params,
      supports: params.supports.map((support: Dressing.ISupport): Dressing.ISupport => ({
        ...support,
        read(t: number): Dressing.IAnchor {
          latest = Math.max(latest, t);
          const at: Dressing.IAnchor = support.read(t)!;
          return support.owner === "wearer" ? { ...at, velocity: { x: 0, y: 0, z: 0 } } : at;
        },
      })),
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.location!.filmTime, 5);
    assert.equal(latest, 5);
  });

  for (const kind of ["shirt", "trousers"] as const)
    it(`carries the same moving ${kind} through both passages, support changes and removal`, () => {
      const params: Dressing.IParams = fixture(kind);
      const prepared: ReturnType<typeof Dressing.prepare> = Dressing.prepare(params);
      assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
      const { read } = prepared.value;
      for (const t of [5.5, 4.999, 5, 5.001, 5.499, 5.5, 5.501, 7, 7.5, 11, 12, 0]) {
        const sample: Dressing.IFrame = read(t)!;
        assert.equal(sample.item, "costume");
        assert.ok(nclose(sample.velocities[2]!, 0.05, 1e-12));
        assert.ok(nclose(sample.positions[2]! - read(0)!.positions[2]!, 0.05 * t, 1e-12));
        if (t >= 5 && t < 5.5) assert.deepEqual(sample.owners, ["grip", "wearer"]);
        if (t >= 5.5 && t < 7) assert.deepEqual(sample.owners, ["wearer"]);
      }
      assert.deepEqual(read(4.999)!.owners, ["grip"]);
      assert.deepEqual(read(7)!.owners, ["wearer", "grip"]);
      assert.deepEqual(read(7.5)!.owners, ["grip"]);
      assert.deepEqual(read(12)!.owners, ["hanger"]);
    });

  it("reports the first truncated key, a self-dependency, an exchanged opening or a narrow cuff", () => {
    const p: Dressing.IParams = fixture("trousers");
    const first: Dressing.IPassage = p.passages[0]!;
    const truncated: ReturnType<typeof Dressing.prepare> = Dressing.prepare({
      ...p, read: (t: number) => t >= 3.5 ? undefined : p.read(t),
    });
    assert.ok(!truncated.success);
    assert.equal(truncated.errors[0]!.location!.filmTime, 3.5);
    const replaced: ReturnType<typeof Dressing.prepare> = Dressing.prepare({
      ...p, read: (t: number) => t < 5 ? p.read(t) : { ...p.read(t)!, material: "denim" },
    });
    assert.ok(!replaced.success);
    assert.equal(replaced.errors[0]!.location!.filmTime, 5);
    for (const change of [{ opening: "right.cuff" }, { radius: 0.12 }]) {
      const result: ReturnType<typeof Dressing.prepare> = Dressing.prepare({
        ...p, passages: [{ ...first, ...change }, ...p.passages.slice(1)],
      });
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.axis, "opening");
    }
    let reads: number = 0;
    assert.ok(!Dressing.prepare({
      ...p, dependencies: ["leftFoot"], read: (t: number) => { ++reads; return p.read(t); },
    }).success);
    assert.equal(reads, 0);
    assert.ok(!Dressing.prepare({
      ...p, supports: p.supports.map((s, i) => i === 1 ? { ...s, end: 5 } : s),
    }).success);
  });
});
