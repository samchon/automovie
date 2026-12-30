import {
  AutoMovieGeometryGarment as Garment,
  AutoMovieGeometryGarmentPlacement as Placement,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { it } from "vitest";

import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeHandwear as Hand } from "./AutoMovieArchetypeHandwear";

const finger = { width: 0.021, length: 0.07, gusset: 0.01 };
const params: Hand.IParams = {
  side: "right", kind: "full", palm: 0.1, thumbBase: 0.035,
  thumb: { width: 0.03, length: 0.055, gusset: 0.013 },
  fingers: [finger, { ...finger, length: 0.08 }, finger, { ...finger, length: 0.055 }],
  allowance: 0.001, density: 0.2,
};

it("joins the palm, back and gussets around each closed or open digit", () => {
  for (const side of ["left", "right"] as const)
    for (const kind of ["full", "fingerless", "mitten"] as const) {
      const fingers = kind === "mitten" ? [{ ...finger, width: 0.09 }] : params.fingers;
      const cut = cutGarment(Hand.draft(undefined, { ...params, kind, side, fingers }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const topology = cut.value.topology!;
      if (kind === "mitten") assertGarmentGirth(cut.value, "wrist", 2 * fingers[0]!.width);
      assert.equal(topology.rims.length, kind === "fingerless" ? 6 : 1);
      assert.ok(topology.rims.some((rim) => rim.names.every((name) => name === "wrist")));
      assert.equal(cut.value.outlines.length, kind === "mitten" ? 10 : 22);
      assert.ok(topology.seams.every((s) => s.a.length === s.b.length));
      const { placements, holds } = cut.value;
      assert.deepEqual(holds.map(({ opening, around }) => [opening, around]), [["wrist", side + "Hand"]]);
      for (const panel of ["palm", "back"]) {
        assert.equal(placements[panel]!.around, side + "Hand");
        assert.equal(placements[panel]!.within, true);
      }
      const parts = kind === "mitten" ? ["Thumb", "Hand"] : ["Thumb", "Index", "Middle", "Ring", "Little"];
      for (const [index, part] of parts.entries()) {
        const stall = index === 0 ? "thumb" : `finger${index - 1}`;
        for (const piece of ["palm", "back", "left", "right"]) {
          const placement = placements[`${stall}.${piece}`]!;
          assert.equal(placement.around, side + part);
          assert.equal(placement.within, true);
          assert.equal(placement.translation.y, part === "Hand" ? params.palm : 0);
        }
        assert.ok(placements[stall + ".palm"]!.translation.z > 0);
        assert.ok(placements[stall + ".back"]!.translation.z < 0);
      }
    }
});

it("fits each diamond to its own stall and refuses a gusset as wide as the seam", () => {
  for (const gusset of [0.009, 0.024, 0.052]) {
    const thumb = { ...params.thumb, gusset };
    const cut = cutGarment(Hand.draft(undefined, { ...params, thumb }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    for (const [i, digit] of [thumb, ...params.fingers].entries()) {
      const name = i === 0 ? "thumb" : `finger${i - 1}`;
      const rise = cut.value.solution[`${name}.rise`]!;
      assert.ok(rise > 0 && rise < digit.length, name);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(rise, digit.gusset) - digit.length) < 1e-8, name);
    }
  }
  const invalid = cutGarment(Hand.draft(undefined, {
    ...params, thumb: { ...params.thumb, gusset: params.thumb.length },
  }));
  assert.ok(!invalid.success && invalid.errors.some((e) => e.path.includes("thumb.gusset")));
});

it("keeps both faces of each free rim wide enough to turn around the hand or digit", () => {
  for (const side of ["left", "right"] as const)
    for (const spacing of [undefined, 0.04]) {
      const cut = cutGarment(Hand.draft(undefined, { ...params, kind: "fingerless", side, spacing }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const openings = {
        wrist: 0.168, "thumb.tip": 0.06, "finger0.tip": 0.042, "finger1.tip": 0.042,
        "finger2.tip": 0.042, "finger3.tip": 0.042,
      };
      for (const [name, girth] of Object.entries(openings)) {
        const rim = cut.value.topology!.rims.find((r) => r.names.every((id) => id === name));
        assert.ok(rim && new Set(rim.particles).size >= 4, JSON.stringify({ name, side, spacing, rim }));
        assertGarmentGirth(cut.value, name, girth);
      }
    }
});

it("holds only the wrist and wraps each open stall once around its own finger on two hand forms", () => {
  for (const side of ["left", "right"] as const) {
    const cut = cutGarment(Hand.draft(undefined, { ...params, kind: "fingerless", side, spacing: 0.007 }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, placements } = cut.value;
    assert.ok(topology);
    const wrist = topology.rims.find(({ names }) => names[0] === "wrist")!;
    const held = Garment.heldParticles(cut.value, topology);
    assert.deepEqual(new Set(held.map(({ particle }) => particle)), new Set(wrist.particles));
    assert.ok(held.every(({ hold, below }) => hold.around === side + "Hand" && below === 0));
    const draws = new Set(topology.particles.flatMap((p, i) => wrist.particles.includes(p) ? [i] : []));
    for (const scale of [0.95, 1]) {
      const rings = new Map<string, Placement.IGarmentRing>();
      const axes = new Map<string, number>();
      // The wrist and five fingers each supply a round section and their own long axis.
      for (const [part, opening, offset, base, radius] of [
        ["Hand", "wrist", 0, 0, 0.025],
        ["Thumb", "thumb.tip", 0.05, 0.035, 0.009],
        ["Index", "finger0.tip", 0.0315, 0.1, 0.006],
        ["Middle", "finger1.tip", 0.0105, 0.1, 0.006],
        ["Ring", "finger2.tip", -0.0105, 0.1, 0.006],
        ["Little", "finger3.tip", -0.0315, 0.1, 0.006],
      ] as const) {
        const x = offset * (side === "left" ? -1 : 1);
        axes.set(opening, x);
        const ring = Placement.prepareGarmentRing({
          front: { x: 0, y: 0, z: 1 },
          line: [{ x, y: base, z: 0 }, { x, y: base + 0.1, z: 0 }],
          points: Array.from({ length: 24 }, (_, i) => ({
            x: x + scale * radius * AutoMovieGeometryMath.cos(i * Math.PI / 12),
            y: base, z: scale * radius * AutoMovieGeometryMath.sin(i * Math.PI / 12),
          })),
        });
        assert.ok(ring);
        rings.set(side + part, ring);
      }
      const places = Placement.placeGarment(topology, placements, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, rings);
      assert.ok(Placement.wrapGarment({
        topology, placements, rings, places, surfaces: [], held: draws, shut: [], gap: 0.0005, apart: 0.001,
      }));
      for (const { names, particles } of topology.rims) {
        const x = axes.get(names[0]!)!;
        const loop = particles.map((id) => {
          const i = topology.particles.indexOf(id);
          return { x: places[3 * i]! - x, z: places[3 * i + 2]! };
        });
        let angle = 0;
        for (const [i, a] of loop.entries()) {
          const b = loop[(i + 1) % loop.length]!;
          angle += AutoMovieGeometryMath.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
        }
        assert.ok(Math.abs(Math.abs(angle) - 2 * Math.PI) < 1e-9, JSON.stringify({ side, scale, names, angle }));
      }
    }
  }
});

it("rejects a thumb root above the palm", () => {
  const cut = cutGarment(Hand.draft(undefined, { ...params, thumbBase: 0.08 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("thumbBase")));
});
