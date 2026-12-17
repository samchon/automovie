import { AutoMovieArchetypeTrousers as Trousers } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import type { IAutoMovieGarmentLayer, IAutoMovieRenderSoftPropFrame } from "@automovie/interface";
import { AutoMovieRenderGarment } from "@automovie/render";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieMotionGarmentPose as Pose } from "../../garment";

/** Translate a finished cut vertically, keeping every limb section fixed. */
it("takes a sewn cut through fit, swept admission, support changes and film seeking", () => {
  const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.04, knee: 0.34, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.72 };
  const even = (value: number): Trousers.IQuarters =>
    ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  const cut = Trousers.prepare({
    waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
    rise: 0.32, depth: 0.17, band: 0.035, left: leg, right: leg, segments: 8, levels: [], darts: [],
    allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
  });
  if (!cut.success) assert.fail(JSON.stringify(cut.errors));
  const { topology, fit } = cut.value;
  const indices: number[] = topology.indices.map((i: number): number => topology.particles[i]!);
  const down: Trousers.IBend = { thigh: 0, shin: 0, offset: 0.102 };
  let calls: number = 0;
  const track: Pose.ITrack = {
    subject: "person/trousers", item: "trousers", cut: "cut-1", material: "linen",
    topology, limit: { bytes: 1e6, observations: 1e5 },
    boundaries: [{ time: 0, support: "hanger" }, { time: 1, support: "wearer" }, { time: 2, support: "hand" }],
    fit({ time }) {
      ++calls;
      return fit({ waist: { x: 0, y: 1.1 + 0.01 * time, z: 0 }, left: down, right: down });
    },
    check(_a, _b, start, end) {
      return Contact.check({
        cloth: { start, end, indices, deviation: 0 },
        clearance: 0, selfClearance: 0.0001, activation: 0, timeTolerance: 1e-6, budget: 128,
      });
    },
  };
  const recorded = Pose.prepare(track);
  if (!recorded.success) assert.fail(JSON.stringify(recorded.errors));
  const layer: IAutoMovieGarmentLayer = {
    history: recorded.value,
    finish: { id: "linen", baseColor: { r: 0.2, g: 0.3, b: 0.4, a: 1, hex: null }, roughness: 0.8, metallic: 0 },
  };
  const read = AutoMovieRenderGarment.prepare([layer]);
  const initial: IAutoMovieRenderSoftPropFrame = read(0)[0]!;
  for (const t of [1, 2, 0.5, 1.25, 0, 0.5]) {
    const mesh = read(t)[0]!.surface.mesh;
    assert.ok(nclose(mesh.positions[1]! - initial.surface.mesh.positions[1]!, 0.01 * t, 1e-12));
    assert.equal(mesh.uvs!.length, topology.flat.length * 2);
    assert.deepEqual(mesh.physicalVertices!.vertices, topology.particles);
  }
  assert.equal(calls, 3);
});
