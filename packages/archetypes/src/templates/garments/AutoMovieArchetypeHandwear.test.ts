import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryGarmentPlacement,
  AutoMovieGeometryMath,
  AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieDressingSurface, IAutoMovieGarmentRing,
  IAutoMovieGarmentTopology, IAutoMovieVector2,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";
import assert from "node:assert/strict";
import { it } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { assertGarmentTranslation } from "../../internal/test/archetypes/assertGarmentTranslation";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeDressing } from "../../primitives/garment/AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentFabric } from "../../primitives/garment/AutoMovieArchetypeGarmentFabric";
import { AutoMovieArchetypeHandwear } from "./AutoMovieArchetypeHandwear";

const finger = { width: 0.021, length: 0.07, gusset: 0.01 };
const params: AutoMovieArchetypeHandwear.IParams = {
  side: "right", kind: "full", palm: 0.1, thumbBase: 0.035,
  thumb: { width: 0.03, length: 0.055, gusset: 0.013 },
  fingers: [finger, { ...finger, length: 0.08 }, finger, { ...finger, length: 0.055 }],
  allowance: 0.001, density: 0.2,
};

it("joins the palm, back and gussets around each closed or open digit", () => {
  for (const side of ["left", "right"] as const)
    for (const kind of ["full", "fingerless", "mitten"] as const) {
      const fingers = kind === "mitten" ? [{ ...finger, width: 0.09 }] : params.fingers;
      const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, kind, side, fingers }));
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
    const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, thumb }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    for (const [i, digit] of [thumb, ...params.fingers].entries()) {
      const name = i === 0 ? "thumb" : `finger${i - 1}`;
      const rise = cut.value.solution[`${name}.rise`]!;
      assert.ok(rise > 0 && rise < digit.length, name);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(rise, digit.gusset) - digit.length) < 1e-8, name);
    }
  }
  const draft = AutoMovieArchetypeHandwear.draft(undefined, {
    ...params, thumb: { ...params.thumb, gusset: params.thumb.length },
  });
  assert.equal(draft.figures!.find(({ id }) => id === "thumb.gusset")!.value, 0.055);
  for (const panel of ["thumb.left", "thumb.right"]) {
    assert.ok(draft.pieces.some(({ id }) => id === panel));
    assert.deepEqual(draft.seams.filter(({ b }) => b[0]!.panel === panel).map(({ a }) => a[0]!.panel),
      ["thumb.palm", "thumb.back"]);
  }
  const invalid = cutGarment(draft);
  assert.ok(!invalid.success && invalid.errors.some((e) => e.path.includes("thumb.gusset")));
});

it("matches unequal finger roots to the palm and locates each gusset on both hands", () => {
  const fingers = [
    { ...finger, width: 0.024, root: 0.003 },
    { ...finger, width: 0.022, root: 0.006 },
    { ...finger, width: 0.02, root: 0.002 },
    { ...finger, width: 0.018, root: -0.004 },
  ];
  for (const side of ["left", "right"] as const) {
    const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, side, fingers }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { pattern, placements, topology } = cut.value;
    assert.ok(topology);
    const palm = pattern.panels.find(({ id }) => id === "palm")!;
    for (const [i, digit] of fingers.entries()) {
      const part = `finger${i}`;
      const root = palm.edges.find(({ id }) => id === part)!.points;
      assert.ok(Math.abs(Math.abs(root[0]!.x - root.at(-1)!.x) - digit.width) < 1e-12);
      for (const face of ["palm", "back", "left", "right"])
        assert.equal(placements[`${part}.${face}`]!.translation.y, digit.root);
      for (const edge of ["left", "right"]) {
        const place = placements[`${part}.${edge}`]!;
        const outward = side === "right" ? { left: -1, right: 1 } : { left: 1, right: -1 };
        const sign = edge === "left" ? outward.left : outward.right;
        assert.equal(place.turn.y, sign * 90);
        assert.equal(place.translation.x, sign * digit.width);
        assert.equal(place.translation.z, 0);
        const diamond = pattern.panels.find(({ id }) => id === `${part}.${edge}`)!;
        assert.equal(diamond.edges.length, 2);
        for (const { points } of diamond.edges) {
          assert.equal(points.length, 3);
          const [a, m, b] = points;
          const walked = AutoMovieGeometryMath.hypot(m!.x - a!.x, m!.y - a!.y)
            + AutoMovieGeometryMath.hypot(b!.x - m!.x, b!.y - m!.y);
          assert.ok(Math.abs(walked - digit.length) < 1e-8);
        }
      }
    }
    for (const { a, b } of topology.seams)
      for (const [i, row] of a.entries())
        assert.equal(topology.particles[row], topology.particles[b[i]!]);
  }
});

it("keeps both faces of each free rim wide enough to turn around the hand or digit", () => {
  for (const side of ["left", "right"] as const)
    for (const spacing of [undefined, 0.04]) {
      const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, kind: "fingerless", side, spacing }));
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

it.each([0.007, 0.0025])("holds only the wrist and wraps each open stall once around its own finger on two hand forms at %s m", (spacing) => {
  for (const side of ["left", "right"] as const) {
    const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, kind: "fingerless", side, spacing }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, placements } = cut.value;
    assert.ok(topology);
    const wrist = topology.rims.find(({ names }) => names[0] === "wrist")!;
    const held = AutoMovieGeometryGarment.heldParticles(cut.value, topology);
    assert.deepEqual(new Set(held.map(({ particle }) => particle)), new Set(wrist.particles));
    assert.ok(held.every(({ hold, below }) => hold.around === side + "Hand" && below === 0));
    const draws = new Set(topology.particles.flatMap((p, i) => wrist.particles.includes(p) ? [i] : []));
    for (const scale of [0.95, 1]) {
      const rings = new Map<string, AutoMovieGeometryGarmentPlacement.IGarmentRing>();
      const axes = new Map<string, { x: number; radius: number }>();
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
        axes.set(opening, { x, radius: scale * radius });
        const ring = AutoMovieGeometryGarmentPlacement.prepareGarmentRing({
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
      const places = AutoMovieGeometryGarmentPlacement.placeGarment(topology, placements, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, rings);
      assert.ok(AutoMovieGeometryGarmentPlacement.wrapGarment({
        topology, placements, rings, places, surfaces: [], held: draws, shut: [], gap: 0.0005, apart: 0.001,
      }));
      for (const { names, particles } of topology.rims) {
        const { x, radius } = axes.get(names[0]!)!;
        const loop = particles.map((id) => {
          const i = topology.particles.indexOf(id);
          return { x: places[3 * i]! - x, z: places[3 * i + 2]! };
        });
        let angle = 0;
        let nearest = Infinity;
        for (const [i, a] of loop.entries()) {
          const b = loop[(i + 1) % loop.length]!;
          angle += AutoMovieGeometryMath.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
          const dx = b.x - a.x, dz = b.z - a.z;
          const t = Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / (dx * dx + dz * dz)));
          nearest = Math.min(nearest, AutoMovieGeometryMath.hypot(a.x + t * dx, a.z + t * dz));
        }
        assert.ok(Math.abs(Math.abs(angle) - 2 * Math.PI) < 1e-9, JSON.stringify({ side, scale, names, angle }));
        // The straight chords must clear the skin. At 2.5 mm the chords also
        // leave the whole half-millimetre gap before contact is solved.
        assert.ok(nearest > radius, JSON.stringify({ names, nearest, radius }));
        if (spacing === 0.0025) assert.ok(nearest >= radius + 0.0005, JSON.stringify({ names, nearest, radius }));
      }
      if (spacing === 0.007)
        assertWristSupport(topology, places, held.map(({ particle }) => particle), rings.get(side + "Hand")!);
    }
  }
});

/** Isolate the sewn cuff up to the thumb root so no finger or grip can support it. */
function assertWristSupport(
  topology: IAutoMovieGarmentTopology,
  places: Float64Array,
  held: readonly number[],
  wrist: AutoMovieGeometryGarmentPlacement.IGarmentRing,
): void {
  const skin: number[] = [], faces: number[] = [];
  const n = wrist.points.length;
  for (const y of [-0.04, 0, 0.04])
    for (const { x, z } of wrist.points) skin.push(x, y, z);
  for (let i = 0; i < 2 * n; ++i) {
    const j = (i + 1) % n === 0 ? i + 1 - n : i + 1;
    faces.push(i, i + n, j, j, i + n, j + n);
  }
  const carrier = AutoMoviePhysicsGarment.prepareCarrying({ positions: skin, indices: faces });
  assert.ok(carrier.success, carrier.success ? "" : JSON.stringify(carrier.errors));
  const flat: IAutoMovieVector2[] = [];
  const indices: number[] = [], positions: number[] = [];
  const local = new Map<number, number>();
  for (let i = 0; i < topology.indices.length; i += 3) {
    const face = topology.indices.slice(i, i + 3);
    if (!face.every((k) => ["palm", "back"].includes(topology.panels[k]!) && topology.flat[k]!.y <= params.thumbBase))
      continue;
    for (const k of face) {
      const particle = topology.particles[k]!;
      if (!local.has(particle)) {
        local.set(particle, local.size);
        positions.push(...places.subarray(3 * k, 3 * k + 3));
      }
      const row = local.get(particle)!;
      for (let axis = 0; axis < 3; ++axis)
        assert.ok(Math.abs(positions[3 * row + axis]! - places[3 * k + axis]!) < 1e-12);
      indices.push(row);
      flat.push(topology.flat[k]!);
    }
  }
  const rim = held.map((particle) => {
    const row = local.get(particle);
    assert.ok(row !== undefined);
    return row;
  });
  const fabric = {
    id: "knit", density: params.density, thickness: 0.001, warp: 80, weft: 40, shear: 5,
    bending: 0.2 * 9.81 * (0.01 * 0.01 * 0.01), damping: 0, friction: 0.5,
  };
  for (const support of [rim, []]) {
    const bound = carrier.value.bind({
      positions, indices, flat, clearance: fabric.thickness / 2, thickness: { base: fabric.thickness },
      fabric, held: support, stretch: 0.5, ties: [], under: [],
    });
    assert.ok(bound.success, bound.success ? "" : JSON.stringify(bound.errors));
    // The wrist moves sideways. Flex the hand above it independently.
    for (const bend of [0, 0.001, 0.003]) {
      const shift = 0.012;
      const pose = skin.map((v, i) => i % 3 === 0 ? v + shift + (skin[i + 1]! > 0 ? bend : 0) : v);
      const moved = bound.value(pose, [],
        (face) => assert.fail(`Unturned face ${face}`),
        (a, b) => assert.fail(`Crossing faces ${a}, ${b}`),
        (way, limit) => assert.fail(`Movement ${way} exceeds ${limit}`));
      const drift = Math.max(...rim.map((p) => AutoMovieGeometryMath.hypot(
        moved[3 * p]! - positions[3 * p]! - shift,
        moved[3 * p + 1]! - positions[3 * p + 1]!,
        moved[3 * p + 2]! - positions[3 * p + 2]!,
      )));
      if (support.length || bend === 0) assert.ok(drift < 1e-12, String(drift));
      else assert.ok(drift > fabric.thickness / 1000, String(drift));
    }
  }
}

/** A palm with five separate fingers. The dimensions are independent of the glove chart. */
function handForm(scale: number): IAutoMovieDressingSurface {
  const rings: Record<string, IAutoMovieGarmentRing> = {};
  const children: AutoMovieGeometryLoftAssembly.IPart[] = [];
  for (const [name, x, base, tip, radius] of [
    ["rightHand", 0, 0, 0.1, 0.025],
    ["rightThumb", 0.05, 0.035, 0.085, 0.009],
    ["rightIndex", 0.0315, 0.1, 0.165, 0.006],
    ["rightMiddle", 0.0105, 0.1, 0.175, 0.006],
    ["rightRing", -0.0105, 0.1, 0.165, 0.006],
    ["rightLittle", -0.0315, 0.1, 0.15, 0.006],
  ] as const) {
    const section = (y: number, centre: number = x, width: number = radius, depth: number = radius) =>
      Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => [
        centre + scale * width * AutoMovieGeometryMath.cos(i * Math.PI / 12),
        y, scale * depth * AutoMovieGeometryMath.sin(i * Math.PI / 12),
      ]);
    const circle = section(base);
    rings[name] = {
      line: [{ x, y: base, z: 0 }, { x, y: tip, z: 0 }], front: { x: 0, y: 0, z: 1 },
      points: circle.map(([x, y, z]) => ({ x, y, z })),
    };
    const palm = name === "rightHand";
    const from = name === "rightThumb" ? 0.028 : x;
    const start: AutoMovieVector3Tuple = [from, base - (palm ? 0.04 : 0.02), 0];
    const rows = palm
      ? [section(-0.03), circle, section(0.04, 0, 0.039, 0.015), section(0.093, 0, 0.04, 0.012)]
      : [section(base - 0.012, from), circle, section(tip - radius)];
    children.push({ type: "part", name, sketch: { rows, start, end: [x, tip, 0], detail: 0.003 } });
  }
  const { positions, indices } = AutoMovieGeometryLoftAssembly.mesh({ type: "union", radius: 0.001, children });
  return {
    type: "surface", positions, indices, rings,
    joints: { wrist: { x: 0, y: 0, z: 0 }, knuckles: { x: 0, y: 0.1, z: 0 } },
  };
}

it.each([0.95, 1])("carries the complete closed glove from its wrist on a hand of scale %s", (scale) => {
  const wearer = handForm(scale);
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", density: params.density, thickness: 0.001 });
  const glove = AutoMovieArchetypeHandwear.draft(undefined, { ...params, spacing: 0.007, fabric });
  const stack = AutoMovieArchetypeDressing.draft(undefined, {
    id: "hand", wearer,
    layers: [AutoMovieArchetypeDressing.layer({
      id: "glove", garment: glove, at: { x: 0, y: 0, z: 0 },
      clearance: 0.0005, stretch: 0.5, fabric,
    })],
    coverage: {
      standoff: { minimum: 0, maximum: 0.04 },
      regions: [{ name: "hand", by: ["glove"], parts: [{
        bounds: [{ type: "beyond", from: ["wrist"], to: ["knuckles"], share: 0.1 }],
      }] }],
    },
  });
  const layers = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
  assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
  assert.deepEqual(layers.warnings ?? [], []);
  const { cut } = layers.value[0]!;
  assert.deepEqual(cut.holds.map(({ opening, around }) => [opening, around]), [["wrist", "rightHand"]]);
  assert.deepEqual(cut.topology!.rims.map(({ names }) => names[0]), ["wrist"]);
  assert.deepEqual(cut.sites.map(({ id, depth }) => [id, depth]), [["mouth", params.palm]]);
  const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  assert.deepEqual(fit.warnings ?? [], []);
  const { positions } = fit.value.layers[0]!;
  const draw = new Float32Array(positions.length);
  const report = fit.value.update(wearer.positions, [draw], true);
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.findings ?? [], []);
  assert.deepEqual(report.warnings ?? [], []);
  assert.equal(report.regions[0]!.bare, undefined);
  assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [[null, "glove"]]);
  assert.ok(report.contacts![0]!.gap >= 0);
  assert.deepEqual(report.regions.map(({ name, success, reason, uncovered, unresolved }) =>
    [name, success, reason, uncovered, unresolved]), [["hand", true, null, 0, 0]]);
  assert.ok(report.regions[0]!.required > 0);
  for (const [i, value] of draw.entries()) assert.ok(Math.abs(value - positions[i]!) < 1e-6);
  assertGarmentTranslation(fit.value, wearer.positions, report);
});

it("rejects a thumb root above the palm", () => {
  const cut = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, thumbBase: 0.08 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("thumbBase")));
});

it("routes explicit hand and digit ring overrides to custom wearer rings", () => {
  const fingers = params.fingers.map((digit, index) => ({ ...digit, ring: `customFinger${index}` }));
  const custom = AutoMovieArchetypeHandwear.draft(undefined, {
    ...params,
    side: "left",
    hand: "customHand",
    thumb: { ...params.thumb, ring: "customThumb" },
    fingers,
  });
  const cut = cutGarment(custom);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.holds.map(({ opening, around }) => [opening, around]), [["wrist", "customHand"]]);
  assert.equal(cut.value.placements.palm!.around, "customHand");
  assert.equal(cut.value.placements.back!.around, "customHand");
  assert.equal(cut.value.placements["thumb.palm"]!.around, "customThumb");
  for (let index = 0; index < 4; index++) {
    assert.equal(cut.value.placements[`finger${index}.palm`]!.around, `customFinger${index}`);
    assert.equal(cut.value.placements[`finger${index}.back`]!.around, `customFinger${index}`);
  }
  for (const side of ["left", "right"] as const) {
    const standard = cutGarment(AutoMovieArchetypeHandwear.draft(undefined, { ...params, side }));
    assert.ok(standard.success);
    assert.deepEqual(standard.value.holds.map(({ opening, around }) => [opening, around]), [["wrist", `${side}Hand`]]);
    assert.equal(standard.value.placements["thumb.palm"]!.around, `${side}Thumb`);
    assert.equal(standard.value.placements["finger0.palm"]!.around, `${side}Index`);
    assert.equal(standard.value.placements["finger3.palm"]!.around, `${side}Little`);
  }
});
