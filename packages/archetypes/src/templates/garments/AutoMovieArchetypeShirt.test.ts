import { AutoMovieCompilerModel } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertGarmentFields } from "../../internal/test/archetypes/assertGarmentFields";
import { assertGarmentTranslation } from "../../internal/test/archetypes/assertGarmentTranslation";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { strayFromCubic } from "../../internal/test/archetypes/strayFromCubic";
import { AutoMovieArchetypeDressing } from "../../primitives/garment/AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentFabric } from "../../primitives/garment/AutoMovieArchetypeGarmentFabric";

import { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

const QUARTERS = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

/** A shirt for a 1.0 m chest and a 0.92 m hip, ease and sleeve measured on a standing adult. */
function params(
  change: Partial<AutoMovieArchetypeShirt.IParams> = {},
): AutoMovieArchetypeShirt.IParams {
  return {
    left: {
      shoulder: 0.21,
      arm: 0.3,
      ease: 0.04,
      length: 0.62,
      cuff: 0.24,
      passage: 0.22,
      lowered: 0,
      forward: 0,
    },
    chest: quarters(1.0 / 4),
    chestEase: quarters(0.02),
    hip: quarters(0.92 / 4),
    hipEase: quarters(0.02),
    levels: [],
    allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    density: 0.12,
    torso: 0.7,
    depth: 0.2,
    slope: { front: 13, back: 13 },
    halfNeck: 0.08,
    frontDrop: 0.08,
    backDrop: 0.02,
    placket: 0.02,
    band: 0.04,
    stations: [0.1, 0.25, 0.4, 0.55],
    segments: 8,
    ...change,
  };
}

/**
 * A trunk with round sides, less deep at its shoulders than at the chest. The shoulders fall as those of the vest from the
 * side of its neck on, so that they bear it over their whole length. The flat front carries the patch. It is made for this
 * cut, and shows nothing about how a vest fits a person.
 *
 * @param shoulder Half its depth in metres at the shoulders.
 */
function stand(width: number, depth: number, shoulder = 0.055) {
  const { halfNeck, slope } = params();
  const round = 0.04;
  const contourOf = (deep: number) => {
    const quarter = [[halfNeck, deep] as const, ...[[0, 1], [Math.SQRT1_2, Math.SQRT1_2], [1, 0]].map(([x, z]) =>
      [width - round * (1 - x!), deep - round * (1 - z!)] as const)];
    const right = [...quarter, ...quarter.map(([x, z]) => [x, -z] as const).reverse()];
    return [...right, ...right.map(([x, z]) => [-x, -z] as const)];
  };
  const contour = contourOf(depth);
  const n = contour.length;
  const indices: number[] = [];
  for (let i = 0; i < n; ++i) {
    const j = (i + 1) % n;
    for (const row of [0, n]) indices.push(row + i, row + j, row + n + j, row + i, row + n + j, row + n + i);
    if (i > 0 && j > 0) indices.push(0, j, i);
  }
  // Both shoulders, and what lies between them.
  for (const first of [0, n / 2])
    for (let i = first + 1; i < first + n / 2 - 1; ++i) indices.push(2 * n + first, 2 * n + i, 2 * n + i + 1);
  indices.push(...[n - 1, 0, n / 2 - 1, n - 1, n / 2 - 1, n / 2].map((corner) => 2 * n + corner));
  const fall = AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(slope.front));
  return {
    type: "surface" as const,
    positions: [
      ...[0, 0.6].flatMap((y) => contour.flatMap(([x, z]) => [x, y, z])),
      ...contourOf(shoulder).flatMap(([x, z]) => [x, 0.76 - fall * (Math.abs(x) - halfNeck), z]),
    ],
    indices,
    joints: {
      base: { x: 0, y: 0, z: 0 },
      up: { x: 0, y: 0.76, z: 0 },
      side: { x: 0.1, y: 0, z: 0 },
      front: { x: 0, y: 0, z: depth },
    },
    rings: {
      trunk: {
        points: contour.map(([x, z]) => ({ x, y: 0.38, z })),
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
    },
  };
}

/** Both vest layers start from one buttoned-front cut. */
function vestCut() {
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.001 });
  const { cuffFabric: _cuff, ...body } = params({ density: fabric.density });
  const vest = AutoMovieArchetypeShirt.block({
    ...body, sleeveless: true, left: { shoulder: 0.19 },
  }, { id: "shell" });
  // Twice the bending length of the knit, the cube root of its bending stiffness over its weight, so that it can fold.
  return { fabric, garment: AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "vest", density: fabric.density, spacing: 0.044, parts: [vest] }) };
}

/** A closed button brings two folded plackets into contact. It must not sew them into one point. */
function assertVestButton(cut: IAutoMovieGarmentCut, positions: ArrayLike<number>, thickness: number): void {
  const topology = cut.topology!;
  const button = topology.closures?.find(({ id }) => id === "shell.placket.0");
  assert.ok(button);
  const { left, right } = button;
  assert.deepEqual([topology.panels[left], topology.panels[right]], ["shell.left.placket", "shell.right.placket"]);
  for (const draw of [left, right]) assert.ok(nclose(topology.flat[draw]!.y, 0.1, 1e-12));
  assert.notEqual(topology.particles[left], topology.particles[right]);
  const gap = AutoMovieGeometryMath.hypot(
    positions[3 * left]! - positions[3 * right]!,
    positions[3 * left + 1]! - positions[3 * right + 1]!,
    positions[3 * left + 2]! - positions[3 * right + 2]!,
  );
  // Three plies at the button. Each surface stays within a quarter ply
  // of contact, on the outside of the other placket.
  assert.ok(gap >= 3 * thickness && gap <= 3.5 * thickness, JSON.stringify({ gap, thickness }));
}

/** The same patch on the stand and on a flat wearer with a known separation. */
function vestPatch(fabric: AutoMovieArchetypeDressing.ILayer["fabric"]) {
  const patch = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "gauze", density: fabric.density, parts: [AutoMovieArchetypeGarmentPiece.patch({
      id: "gauze", allowance: 0, grain: { x: 0, y: 1 },
      shape: { type: "strip", width: 0.06, length: 0.1 },
      placement: { translation: { x: 0, y: 0, z: 0 } },
    })],
  });
  const base = { fabric, stretch: 0.05, at: { x: 0, y: 0.8, z: 0 }, color: "#aabbcc" };
  const clearance = 0.001;
  const flat = (z: number) => AutoMovieArchetypeDressing.draft(undefined, {
    id: "flat",
    wearer: {
      type: "surface", joints: {},
      positions: [-0.2, 0, 0, 0.2, 0, 0, 0.2, 1, 0, -0.2, 1, 0], indices: [0, 1, 2, 0, 2, 3],
    },
    layers: [AutoMovieArchetypeDressing.layer({ ...base, at: { ...base.at, z }, id: "patch", garment: patch, clearance })],
  });
  return { patch, base, clearance, flat };
}

describe("AutoMovieArchetypeShirt", (): void => {
  it("reports surface clearance for the touching patch and accepts it off the wearer", () => {
    const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.001 });
    const { clearance, flat } = vestPatch(fabric);
    const touching = archetypeFamilyCompiler.model.product(flat(0), { type: "layers" });
    assert.ok(!touching.success, "The patch lies on the wearer without the required clearance.");
    assert.deepEqual(touching.errors.map(({ segments }) => segments), [["layers", 0]]);
    assert.match(touching.errors[0]!.reason, /surface clearance.*patch/u);
    assert.deepEqual(touching.value?.map(({ id }) => id), ["patch"]);
    const separated = archetypeFamilyCompiler.model.product(flat(clearance + fabric.thickness / 2), { type: "layers" });
    assert.ok(separated.success, separated.success ? "" : JSON.stringify(separated.errors));
    assert.deepEqual(separated.value.map(({ id }) => id), ["patch"]);
  });

  it("retains scoped facing widths and independent button pairs when the two fronts overlap", () => {
    const { cuffFabric: _cuff, ...body } = params();
    for (const [name, placket] of [["shell", body.placket], ["lining", 0.014]] as const) {
      const vest = AutoMovieArchetypeShirt.block({
        ...body, placket, sleeveless: true, left: { shoulder: 0.19 },
      }, { id: name });
      const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "vest", density: body.density, parts: [vest] });
      const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", density: body.density, thickness: 0.001 });
      const support = { garment, fabric, stretch: 0.05, at: { x: 0, y: 0.8, z: 0 }, color: "#aabbcc" };
      const inner = AutoMovieArchetypeDressing.layer({
        ...support, id: "inner", clearance: 0.003, fastened: [`${name}.placket.1`, `${name}.placket.3`],
      });
      const outer = AutoMovieArchetypeDressing.layer({ ...support, id: "outer", clearance: 0.005, fastened: [] });
      const stack = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: stand(0.18, 0.07), layers: [inner, outer] });
      assert.deepEqual(stack.layers.map(({ fastened }) => fastened), [[`${name}.placket.1`, `${name}.placket.3`], []]);
      assert.deepEqual(inner.garment, outer.garment);
      const result = cutGarment(inner.garment);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { topology, placements, pattern } = result.value;
      assert.ok(topology);
      const sides = ["left", "right"].map((side) => `${name}.${side}.placket`);
      const ranges = sides.map((id) => {
        const panel = pattern.panels.find((p) => p.id === id);
        assert.ok(panel);
        const hem = panel.edges.find((e) => e.id === `${name}.hem`);
        assert.ok(hem);
        const place = placements[id]!;
        assert.equal(place.around, "trunk");
        assert.equal(place.turn.y, 0);
        const xs = hem.points.map((p) => p.x + place.translation.x - place.pivot.x);
        assert.ok(nclose(Math.max(...xs) - Math.min(...xs), 2 * placket, 1e-12));
        return { start: Math.min(...xs), end: Math.max(...xs), center: place.translation.x };
      });
      const [a, b] = ranges;
      assert.equal(a!.center, 0.005);
      assert.equal(b!.center, -0.005);
      for (const side of ["left", "right"]) {
        const front = placements[`${name}.${side}.front`]!;
        const back = placements[`${name}.${side}.back`]!;
        assert.deepEqual(front.translation, placements[`${name}.${side}.placket`]!.translation);
        assert.equal(back.translation.x, 0);
        assert.equal(back.turn.y, 180);
        assert.equal(back.around, "trunk");
      }
      const lap = b!.end - a!.start;
      assert.ok(nclose(lap, 2 * placket - (a!.center - b!.center), 1e-12));
      assert.ok(lap > 0 && lap < 2 * placket);
      assert.equal(topology.closures!.length, body.stations.length);
      const shut = topology.closures!.filter(({ id }) => inner.fastened!.includes(id));
      assert.deepEqual(shut.map(({ id }) => id), inner.fastened);
      for (const [i, { left, right }] of shut.entries())
        for (const draw of [left, right]) assert.ok(nclose(topology.flat[draw]!.y, [0.25, 0.55][i]!, 1e-12));
      for (const [i, { id, left, right }] of topology.closures!.entries()) {
        assert.equal(id, `${name}.placket.${i}`);
        assert.deepEqual([topology.panels[left], topology.panels[right]], sides);
        assert.notEqual(topology.particles[left], topology.particles[right]);
        for (const draw of [left, right]) {
          const { x, y } = topology.flat[draw]!;
          assert.ok(nclose(x, 0, 1e-12) && nclose(y, body.stations[i]!, 1e-12));
        }
      }
    }
  });

  it.each([
    { width: 0.17, depth: 0.08 },
    { width: 0.18, depth: 0.07 },
  ])("separates the vest shoulders above the cap from the supported side seams at $width", ({ width, depth }) => {
    const wearer = stand(width, depth);
    const result = cutGarment(vestCut().garment);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { topology, placements } = result.value;
    assert.ok(topology);
    const { points } = wearer.rings.trunk;
    const half = points.reduce((sum, a, i) => {
      const b = points[(i + 1) % points.length]!;
      return sum + AutoMovieGeometryMath.hypot(b.x - a.x, b.z - a.z);
    }, 0) / 2;
    // The two flat faces have opposite normals. If both were carried
    // around the same stand section, their centres would be half a turn apart.
    const cap = wearer.joints.up.y;
    const spot = (draw: number) => {
      const id = topology.panels[draw]!;
      const { pivot, turn, translation, around } = placements[id]!;
      const flat = topology.flat[draw]!;
      assert.equal(around, "trunk");
      const front = id.endsWith(".front");
      assert.equal(turn.y, front ? 0 : 180);
      return {
        front, height: 0.8 + translation.y + flat.y - pivot.y,
        reach: Math.abs(translation.x + (flat.x - pivot.x) * (front ? 1 : -1)),
      };
    };
    for (const side of ["left", "right"]) {
      for (const name of ["shoulder", "side"]) {
        const seam: typeof topology.seams[number] =
          topology.seams.find(({ id }) => id === `shell.${side}.${name}`)!;
        assert.ok(seam.a.length >= 2 && seam.b.length === seam.a.length);
        for (const [i, draw] of seam.a.entries()) {
          const paired: number = seam.b[i]!;
          const a = spot(draw);
          const b = spot(paired);
          assert.equal(topology.particles[draw], topology.particles[paired]);
          assert.notEqual(a.front, b.front);
          assert.ok(nclose(a.height, b.height, 1e-12));
          if (name === "shoulder") {
            assert.ok(a.height > cap);
            assert.ok(a.reach + b.reach < half);
          } else {
            assert.ok(a.height < cap && a.height > wearer.joints.base.y);
            assert.ok(a.reach + b.reach > half);
          }
        }
      }
    }
  });

  it("fits and sews four asymmetric tabs to the scoped waist in chart order", (): void => {
    const arcs = { frontLeft: 0.26, frontRight: 0.25, backLeft: 0.24, backRight: 0.23 };
    const ease = { frontLeft: 0.03, frontRight: 0.015, backLeft: 0.02, backRight: 0.01 };
    const top = AutoMovieArchetypeShirt.block(params({
      chest: arcs, hip: arcs, chestEase: ease, hipEase: ease,
      collar: { standHeight: 0.03, leafWidth: 0.05 }, breastPocket: true, hemBand: 0.05,
    }), { id: "upper", attachedWaist: true });
    const tabs = QUARTERS.flatMap((quarter): AutoMovieArchetypeGarmentPiece.IPart[] => {
      const waist = top.ports[`waist.${quarter}`]!;
      const x = { at: 0, plus: { [quarter]: 1 } };
      const tab = AutoMovieArchetypeGarmentPiece.panel({
        id: quarter, grain: { x: 0, y: 1 },
        runs: [
          { id: "base", from: { x: 0, y: 0 }, allowance: 0, opening: "tab" },
          { id: "right", from: { x, y: 0 }, allowance: 0, opening: "tab" },
          { id: "top", from: { x, y: 0.1 }, allowance: 0 },
          { id: "left", from: { x: 0, y: 0.1 }, allowance: 0, opening: "tab" },
        ],
      });
      const rim = tab.ports.top!;
      return [
        tab,
        {
          unknowns: [{ id: quarter, from: 0.25, below: 0.5 }],
          solve: [{ unknowns: [quarter], lengths: [{ runs: rim.runs, equals: { runs: waist.runs } }] }],
        },
        AutoMovieArchetypeGarmentSeam.join({ id: quarter, a: waist, b: rim }),
      ];
    });
    const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "tabard", density: 0.12, parts: [top, ...tabs] }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { outlines, topology, solids, closures } = cut.value;
    const expected = [0.29, 0.265, 0.26, 0.24];
    for (const [i, quarter] of QUARTERS.entries()) {
      const tab = outlines.find(({ panel }) => panel === quarter)!;
      assert.ok(nclose(tab.grossArea, expected[i]! * 0.1, 1e-9));
      const stitch = topology!.seams.find(({ id }) => id === quarter)!;
      assert.ok(stitch.a.every((v, j) => topology!.particles[v] === topology!.particles[stitch.b[j]!]!));
    }
    const ends = (quarter: string) => {
      const { a } = topology!.seams.find(({ id }) => id === quarter)!;
      return [topology!.panels[a[0]!], topology!.panels[a.at(-1)!]];
    };
    assert.deepEqual(ends("frontLeft"), ["upper.left.placket", "upper.left.front"]);
    assert.deepEqual(ends("frontRight"), ["upper.right.front", "upper.right.placket"]);
    const openings = new Set(topology!.rims.flatMap(({ names }) => names));
    assert.ok(openings.has("upper.breastPocket.mouth") && !openings.has("upper.hem"));
    assert.equal(closures.filter(({ id }) => id === "upper.collar").length, 1);
    assert.equal(solids!.filter(({ site }) => site === "upper.topButton").length, 1);
  });

  it.each([
    { width: 0.17, depth: 0.08 },
    { width: 0.18, depth: 0.07 },
  ])("aligns the vest sides with the trunk ring on a stand of half-width $width", ({ width, depth }) => {
    const { garment } = vestCut();
    const cut = cutGarment(garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { placements, pattern, topology, overlays } = cut.value;
    const facings = pattern.panels.filter(({ id }) => id.endsWith(".placket"));
    assert.deepEqual(facings.map(({ id, plies }) => [id, plies]), [
      ["shell.left.placket", 3], ["shell.right.placket", 3],
    ]);
    assert.deepEqual(overlays, []);
    const [left, right] = facings.map(({ id, edges }) => {
      const place = placements[id]!;
      assert.equal(place.layer ?? 0, 0);
      assert.equal(place.around, "trunk");
      const hem = edges.find((edge) => edge.id === "shell.hem");
      assert.ok(hem && hem.points.length >= 2);
      const xs = hem.points.map(({ x }) => x + place.translation.x - place.pivot.x);
      return { min: Math.min(...xs), max: Math.max(...xs) };
    });
    // The 40 mm facings start 10 mm apart at their centres, leaving a 30 mm overlap.
    assert.ok(nclose(right!.max - left!.min, 0.03, 1e-12));
    const { points, front } = stand(width, depth).rings.trunk;
    assert.deepEqual(front, { x: 0, y: 0, z: 1 });
    const perimeter = points.reduce((sum, a, i) => {
      const b = points[(i + 1) % points.length]!;
      return sum + AutoMovieGeometryMath.hypot(b.x - a.x, b.z - a.z);
    }, 0);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const seam = topology!.seams.find(({ id }) => id === `shell.${side}.side`)!;
      assert.ok(seam.a.length > 1 && seam.a.length === seam.b.length);
      for (const [i, a] of seam.a.entries())
        assert.equal(topology!.particles[a], topology!.particles[seam.b[i]!]!);
      for (const edge of [seam.a, seam.b]) {
        const id = topology!.panels[edge[0]!]!;
        const { around, turn, translation } = placements[id]!;
        const forward = id === `shell.${side}.front`;
        assert.ok(forward || id === `shell.${side}.back`);
        assert.equal(around, "trunk");
        assert.equal(turn.y, forward ? 0 : 180);
        assert.ok(forward ? translation.z > depth : translation.z < -depth);
        for (const v of edge) {
          const x = topology!.flat[v]!.x;
          const lateral = translation.x + (forward ? x : -x);
          assert.ok(sign * lateral > perimeter / 4, JSON.stringify({ id, x, lateral, perimeter }));
        }
      }
    }
  });

  const region = (id: string, front: boolean) => ({
    name: id,
    by: [id],
    parts: [{
      bounds: [
        { type: "beyond" as const, from: ["base"], to: ["side"], share: front ? -0.2 : -0.8 },
        { type: "before" as const, from: ["base"], to: ["side"], share: front ? 0.2 : 0.8 },
        { type: "beyond" as const, from: ["base"], to: ["up"], share: front ? 0.45 : 0.3 },
        { type: "before" as const, from: ["base"], to: ["up"], share: front ? 0.55 : 0.7 },
        { type: front ? "beyond" as const : "before" as const, from: ["base"], to: ["front"], share: 0 },
      ],
    }],
  });

  it.each([
    { width: 0.17, depth: 0.08, id: "inner", clearance: 0.003, fastened: ["shell.placket.0"] },
    { width: 0.17, depth: 0.08, id: "outer", clearance: 0.005, fastened: [] },
    { width: 0.18, depth: 0.07, id: "inner", clearance: 0.003, fastened: ["shell.placket.0"] },
    { width: 0.18, depth: 0.07, id: "outer", clearance: 0.005, fastened: [] },
  ])("fits the $id vest alone on the $width stand", ({ width, depth, id, clearance, fastened }) => {
    const { fabric, garment } = vestCut();
    const { base } = vestPatch(fabric);
    const wearer = stand(width, depth);
    const single = AutoMovieArchetypeDressing.draft(undefined, {
      id, wearer, layers: [AutoMovieArchetypeDressing.layer({ ...base, id, garment, clearance, fastened })],
      coverage: { standoff: { minimum: 0, maximum: 0.04 }, regions: [region(id, false)] },
    });
    const layers = archetypeFamilyCompiler.model.product(single, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    const layer = layers.value[0]!;
    assert.equal(layer.support.stretch, 0.05);
    assert.deepEqual(layer.support.fastened, id === "inner" ? ["shell.placket.0"] : []);
    const fit = archetypeFamilyCompiler.model.product(single, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    const { positions, indices } = fit.value.layers[0]!;
    if (fastened.length) assertVestButton(layer.cut, positions, fabric.thickness);
    const draw = new Float32Array(positions.length);
    const report = fit.value.update(wearer.positions, [draw], true);
    if (!report.success) {
      const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf(layer.surface.mesh);
      const { panels, flat } = layer.cut.topology!;
      const face = (index: number) => Array.from(indices.slice(3 * index, 3 * index + 3), (row) =>
        [panels[row], row, flat[row]]);
      const crossings = (pose: ArrayLike<number>) => inspect(pose).crossings.map(({ triangle, other }) =>
        [face(triangle), face(other)]);
      assert.fail(JSON.stringify({ report, physical: crossings(positions), draw: crossings(draw) }));
    }
    if (fastened.length) assertVestButton(layer.cut, draw, fabric.thickness);
    assert.equal(report.regions.length, 1);
    const area = report.regions[0]!;
    assert.equal(area.name, id);
    assert.equal(area.reason, null);
    assert.equal(area.success, true);
    assert.deepEqual(report.findings ?? [], []);
    assert.deepEqual(report.warnings ?? [], []);
    assert.ok(nclose(area.required, 0.16 * 0.304, 1e-6));
    assert.equal(area.uncovered, 0);
    assert.equal(area.unresolved, 0);
    assert.equal(area.bare, undefined);
    assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [[null, id]]);
    assert.ok(report.contacts![0]!.gap >= 0, JSON.stringify(report.contacts));
    const moved = assertGarmentTranslation(fit.value, wearer.positions, report);
    if (fastened.length) assertVestButton(layer.cut, moved[0]!, fabric.thickness);
    // A successful coverage read can still come from cloth that never settled.
    assert.deepEqual(layers.warnings ?? [], []);
    assert.deepEqual(fit.warnings ?? [], []);
  });

  it.each([
    { width: 0.17, depth: 0.08 },
    { width: 0.18, depth: 0.07 },
  ])("keeps a dressing patch and two uses of one vest independent on a stand of half-width $width", ({ width, depth }) => {
    const { fabric, garment } = vestCut();
    const { patch, base, clearance } = vestPatch(fabric);
    const wearer = stand(width, depth);
    const at = { x: 0, y: 0.38, z: depth + clearance + fabric.thickness / 2 };
    const stack = AutoMovieArchetypeDressing.draft(undefined, {
      id: "stand", wearer,
      layers: [
        AutoMovieArchetypeDressing.layer({ ...base, id: "patch", garment: patch, clearance, at }),
        AutoMovieArchetypeDressing.layer({ ...base, id: "inner", garment, clearance: 0.003, fastened: ["shell.placket.0"] }),
        AutoMovieArchetypeDressing.layer({ ...base, id: "outer", garment, clearance: 0.005, fastened: [] }),
      ],
      coverage: {
        standoff: { minimum: 0, maximum: 0.04 },
        regions: [region("patch", true), region("inner", false), region("outer", false)],
      },
    });
    const layers = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    const [patchLayer, inner, outer] = layers.value;
    assert.deepEqual(layers.value.map(({ id }) => id), ["patch", "inner", "outer"]);
    assert.ok(patchLayer!.cut.topology!.rims[0]!.names.includes("gauze.rim"));
    assert.deepEqual(inner!.cut.outlines, outer!.cut.outlines);
    assert.equal(inner!.support.stretch, 0.05);
    assert.equal(outer!.support.stretch, 0.05);
    assert.deepEqual(inner!.support.fastened, ["shell.placket.0"]);
    assert.deepEqual(outer!.support.fastened, []);
    const rims = inner!.cut.topology!.rims.map(({ names }) => [...new Set(names)].sort());
    assert.ok(rims.some((names) => names.includes("shell.left.armhole")));
    assert.ok(rims.some((names) => names.includes("shell.right.armhole")));
    assert.ok(rims.some((names) => names.includes("shell.hem") && names.includes("shell.neck")));
    const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    assertVestButton(inner!.cut, fit.value.layers[1]!.positions, fabric.thickness);
    const draws = fit.value.layers.map(({ positions }) => new Float32Array(positions.length));
    const report = fit.value.update(wearer.positions, draws, true);
    assert.ok(report.success, report.success ? "" : JSON.stringify(report));
    assertVestButton(inner!.cut, draws[1]!, fabric.thickness);
    assert.equal(report.regions.length, 3);
    assert.deepEqual(report.findings ?? [], []);
    assert.deepEqual(report.warnings ?? [], []);
    for (const area of report.regions) {
      assert.equal(area.reason, null);
      assert.equal(area.success, true);
      assert.ok(nclose(area.required, area.name === "patch" ? 0.04 * 0.076 : 0.16 * 0.304, 1e-6));
      assert.equal(area.uncovered, 0);
      assert.equal(area.unresolved, 0);
      assert.equal(area.bare, undefined);
    }
    assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["inner", "outer", "patch"]);
    assert.deepEqual(report.contacts!.map(({ inner, outer }) => [inner, outer].join("/")).sort(), [
      "/inner", "/outer", "/patch", "inner/outer", "patch/inner", "patch/outer",
    ]);
    for (const contact of report.contacts!) assert.ok(contact.gap >= 0, JSON.stringify(contact));
    const skin = report.contacts!.find(({ inner, outer }) => inner === null && outer === "patch")!;
    assert.ok(nclose(skin.gap, clearance, 1e-6));
    const moved = assertGarmentTranslation(fit.value, wearer.positions, report);
    assertVestButton(inner!.cut, moved[1]!, fabric.thickness);
    assert.deepEqual(layers.warnings ?? [], []);
    assert.deepEqual(fit.warnings ?? [], []);
  });

  it("tells how far the outer vest must stretch over shoulders that are as deep as the chest", () => {
    const { fabric, garment } = vestCut();
    const { base } = vestPatch(fabric);
    const result = archetypeFamilyCompiler.model.product(AutoMovieArchetypeDressing.draft(undefined, {
      id: "stand", wearer: stand(0.17, 0.08, 0.08),
      layers: [
        AutoMovieArchetypeDressing.layer({ ...base, id: "inner", garment, clearance: 0.003, fastened: ["shell.placket.0"] }),
        AutoMovieArchetypeDressing.layer({ ...base, id: "outer", garment, clearance: 0.005, fastened: [] }),
      ],
    }), { type: "layers" });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["layers", 1]], JSON.stringify(result.errors));
    // The cloth is at rest there, so its fit is known.
    assert.match(result.errors[0]!.reason, /^stretch: .+ must stretch by .+ to fit/u);
    assert.deepEqual(result.value?.map(({ id }) => id), ["inner", "outer"]);
    assert.deepEqual(result.warnings ?? [], []);
  });

  it("cuts a shirt from a body's measures", (): void => {
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
  });

  it("cuts a larger shirt for a larger chest", (): void => {
    const small = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    const large = cutGarment(AutoMovieArchetypeShirt.draft(undefined,
      params({ chest: quarters(1.2 / 4), hip: quarters(1.12 / 4) }),
    ));
    assert.ok(small.success && large.success);
    // Each quarter is measured outward from its centre line, so its underarm lies at its width.
    const girth = ({ pattern: { panels } }: typeof small.value): number =>
      ["left.front", "left.back", "right.front", "right.back"].reduce((sum, id) => {
        const { points } = panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "armhole")!;
        return sum + Math.max(...points.map(({ x }) => Math.abs(x)));
      }, 0);
    // The chest and four times 20 mm of ease.
    assert.ok(Math.abs(girth(small.value) - 1.08) < 1e-9, `${girth(small.value)}`);
    assert.ok(Math.abs(girth(large.value) - 1.28) < 1e-9, `${girth(large.value)}`);
  });

  it("reports the collar stand and leaf limits in pattern order", () => {
    const collar = { standHeight: 0, leafWidth: 0 };
    const draft = AutoMovieArchetypeShirt.draft(undefined, params({ collar }));
    assert.deepEqual(
      draft.limits?.map(({ path }) => "$." + path).filter((path) =>
        path === "$.collar.standHeight" || path === "$.collar.leafWidth"),
      ["$.collar.standHeight", "$.collar.leafWidth"],
    );
    const cut = cutGarment(draft);
    assert.ok(!cut.success);
    // Compiler publishes findings in path order, independently of pattern order.
    assert.deepEqual(
      cut.errors.map(({ path }) => path).filter((path) =>
        path === "$.collar.standHeight" || path === "$.collar.leafWidth"),
      ["$.collar.leafWidth", "$.collar.standHeight"],
    );
  });

  it("meshes a collar as finely as its author states", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const particles = (spacing?: number): number =>
      cutShirt({ spacing: 0.05, collar: { ...collar, ...(spacing === undefined ? {} : { spacing }) } })
        .topology!.panels.filter((panel) => panel === "stand" || panel === "leaf").length;
    assert.ok(particles(0.01) > particles());
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ collar: { ...collar, spacing: 0 } })));
    assert.ok(!cut.success);
    assert.ok(cut.errors.some(({ path }) => path === "$.collar.spacing"), JSON.stringify(cut.errors));
  });

  it("cuts a waist that is wider than the chest, with a hem as wide", (): void => {
    const { solution } = cutShirt({ levels: [{ drop: 0.3, arcs: quarters(0.28), ease: quarters(0.02) }] });
    for (const side of ["left", "right"]) {
      assert.ok(Math.abs(solution[`${side}.level0.front`]! - 0.3) < 1e-12);
      assert.equal(solution[`${side}.hem.front`], solution[`${side}.level0.front`]);
    }
  });

  it("gives every level its own ease, and bulges nowhere between them", (): void => {
    const stated = [[0.1, 0.24], [0.25, 0.3], [0.35, 0.28]] as const;
    const { pattern: { panels }, solution } = cutShirt({
      levels: stated.map(([drop, arc]) => ({ drop, arcs: quarters(arc), ease: quarters(0.02) })),
    });
    for (const id of ["left.front", "left.back", "right.front", "right.back"]) {
      const { edges } = panels.find((panel) => panel.id === id)!;
      const points = edges.filter((edge) => edge.id.startsWith("side")).flatMap((edge) => edge.points);
      // From the underarm down, where 0.27 m is the eased chest and the hem as wide as the last level.
      const places = [[0, 0.27], ...stated.map(([drop, arc]) => [drop, arc + 0.02]), [0.5, 0.3]] as const;
      const down = (y: number): number => solution.underarm! - y;
      for (const [drop, width] of places)
        assert.ok(points.some(({ x, y }) => AutoMovieGeometryMath.hypot(Math.abs(x) - width!, down(y) - drop!) < 1e-9), `${id} ${drop}`);
      for (const { x, y } of points) {
        const next = places.findIndex(([drop], i) => i > 0 && down(y) <= drop! + 1e-9);
        const [a, b] = [places[next - 1]![1]!, places[next]![1]!];
        assert.ok(Math.abs(x) > Math.min(a, b) - 1e-9 && Math.abs(x) < Math.max(a, b) + 1e-9, `${id} ${x} ${y}`);
      }
    }
  });

  it("cuts the shoulder of each face at its own measured slope", (): void => {
    // The steepest shoulder turns the neckline tighter than an allowance of 10 mm.
    const allowance = { ...params().allowance, neck: 0.006 };
    for (const [front, back] of [[0, 0], [13, 13], [25, 20], [13, 25]] as const) {
      const { pattern: { panels }, topology } = cutShirt({ slope: { front, back }, allowance });
      for (const [face, slope] of [["front", front], ["back", back]] as const) {
        const { points } = panels.find(({ id }) => id === `left.${face}`)!.edges.find(({ id }) => id === "shoulder")!;
        const [a, b] = [points[0]!, points.at(-1)!];
        const run = Math.abs(b.x - a.x);
        // From the shoulder at 0.21 to the neck at 0.08.
        assert.ok(nclose(run, 0.13, 1e-9), `${run}`);
        assert.ok(nclose(Math.abs(b.y - a.y), 0.13 * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(slope)), 1e-9));
      }
      // Both faces share one tip and one seam, into which the longer face is eased.
      const seam = topology!.seams.find(({ id }) => id === "left.shoulder")!;
      assert.ok(seam.a.every((row, i) => topology!.particles[row] === topology!.particles[seam.b[i]!]));
    }
  });

  it("cuts the front as deep as the stated length of the neckline takes", (): void => {
    for (const neckline of [0.36, 0.4]) {
      const { pattern: { panels } } = cutShirt({ frontDrop: { neckline } });
      const runs = panels.flatMap(({ edges }) => edges.filter(({ id }) => id === "neck"));
      const length: number = runs.flatMap(({ points }) => points.slice(1).map((b, i) => AutoMovieGeometryMath.hypot(b.x - points[i]!.x, b.y - points[i]!.y)))
        .reduce((sum, part) => sum + part, 0);
      assert.equal(runs.length, 6);
      assert.ok(Math.abs(length - neckline) < 1e-6, `${length}`);
    }
  });

  it("repeats the same cut for the same measures", (): void => {
    let cuts: number = 0;
    const model = new AutoMovieCompilerModel({
      observe(event) {
        if (event.type === "execute" && event.name === "garment.cut") ++cuts;
      },
    });
    try {
      const read = (torso: number, id: string) => model.product({
        ...AutoMovieArchetypeShirt.draft(undefined, params({ torso })), id,
      }, { type: "cut" });
      const first = read(0.7, "first");
      assert.ok(first.success, first.success ? "" : JSON.stringify(first.errors));
      assert.equal(cuts, 1);
      assert.deepEqual(read(0.7, "first"), first);
      assert.deepEqual(read(0.7, "renamed"), first);
      assert.equal(cuts, 1);
      const longer = read(0.71, "first");
      assert.ok(longer.success, longer.success ? "" : JSON.stringify(longer.errors));
      assert.notDeepEqual(longer.value.outlines, first.value.outlines);
      assert.equal(cuts, 2);
      assert.deepEqual(read(0.7, "first"), first);
      assert.equal(cuts, 2);
    } finally {
      model.close();
    }
  });

  it("reports the public limits of the torso, levels, buttons and sleeves", (): void => {
    function check(change: Partial<AutoMovieArchetypeShirt.IParams>, fields: readonly string[]): void {
      assertGarmentFields(cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change))), fields);
    }
    // A torso of zero leaves no room for the armholes or any of the four buttons.
    check({
      torso: 0, halfNeck: 0, density: 0, band: 0, segments: 1, spacing: 0,
      slope: { front: -1, back: -1 }, frontDrop: 0, backDrop: 0, placket: 0,
      allowance: { seam: -0.01, neck: -0.01, hem: -0.02, cuff: -0.01 },
    }, [
      "$.allowance.cuff", "$.allowance.hem", "$.allowance.neck", "$.allowance.seam", "$.backDrop", "$.band",
      "$.density", "$.depth", "$.frontDrop", "$.halfNeck", "$.placket",
      "$.segments", "$.slope.back", "$.slope.front", "$.spacing", "$.stations[0]",
      "$.stations[1]", "$.stations[2]", "$.stations[3]", "$.torso",
    ]);
    // An empty chest leaves both pitches outside the front and back armholes.
    check({
      chest: quarters(0), hip: quarters(0), hipEase: quarters(0.04),
      levels: [{ drop: -0.01, arcs: quarters(0), ease: quarters(0.04) }],
    }, [
      "$.chest.backLeft", "$.chest.backRight", "$.chest.frontLeft", "$.chest.frontRight",
      "$.hip.backLeft", "$.hip.backRight", "$.hip.frontLeft", "$.hip.frontRight",
      "$.left.shoulder", "$.left.shoulder",
      "$.levels[0].arcs.backLeft", "$.levels[0].arcs.backRight",
      "$.levels[0].arcs.frontLeft", "$.levels[0].arcs.frontRight",
      "$.levels[0].drop", "$.right.shoulder", "$.right.shoulder",
    ]);
    const base: AutoMovieArchetypeShirt.IParams = params();
    check({
      left: { ...base.left, arm: 0, cuff: 0, passage: 0, length: base.band, ease: -0.01, shoulder: base.halfNeck },
      right: base.left,
    }, ["$.left.arm", "$.left.cuff", "$.left.ease", "$.left.length", "$.left.passage", "$.left.shoulder"]);
  });

  it("keeps signed torso ease separate from the ease of a sleeve", (): void => {
    const base: AutoMovieArchetypeShirt.IParams = params();
    const { solution }: IAutoMovieGarmentCut = cutShirt({
      left: { ...base.left, forward: -5, lowered: 5 },
      chestEase: quarters(-0.01), hipEase: quarters(-0.01),
      levels: [{ drop: 0.3, arcs: quarters(0.23), ease: quarters(-0.005) }],
    });
    // Four equal quarters of a 960 mm chest and a 900 mm waist.
    for (const side of ["left", "right"]) {
      assert.ok(nclose(solution[`${side}.chest.front`]!, 0.24, 1e-12));
      assert.ok(nclose(solution[`${side}.level0.back`]!, 0.225, 1e-12));
    }
  });

  it("names where hands take its cuffs, and its collar and pocket if it has them", (): void => {
    const buttons: string[] = params().stations.map((_, i) => `button${i}`);
    const cuffs: string[] = [...buttons, "leftCuffButton", "leftCuffEdge", "rightCuffButton", "rightCuffEdge"].sort();
    const sites = (change: Partial<AutoMovieArchetypeShirt.IParams>): string[] => {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites({}), cuffs);
    assert.deepEqual(
      sites({ collar: { standHeight: 0.03, leafWidth: 0.05 }, breastPocket: true }),
      [...cuffs, "backCollar", "leftCollar", "rightCollar", "leftPocketMouth", "topButton"].sort(),
    );
  });

  /** Cut a shirt that has to be cut. */
  function cutShirt(change: Partial<AutoMovieArchetypeShirt.IParams>) {
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    return cut.value;
  }

  it("has a button at each place that is named for one, on the centre front", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const { placket, stations } = params();
    const { solids, sites } = cutShirt({ collar });
    assert.deepEqual(solids!.map(({ id }) => id).sort(), sites.map(({ id }) => id).filter((id) => /button/i.test(id)).sort());
    assert.ok(solids!.every(({ id, site, mass }) => id === site && mass > 0));
    // The stand ends a placket's width past the centre front.
    const middle = (id: string): number => {
      const [a, b] = solids!.find((solid) => solid.id === id)!.line;
      return (a.y + b.y) / 2;
    };
    assert.ok(Math.abs(middle("topButton") + placket) < 0.001 && Math.abs(middle("button0")) < 0.001);
    const button = { shape: { type: "sphere", radius: 0.006 }, mass: 0.002 } as const;
    assert.deepEqual(cutShirt({ button }).solids!.map(({ mass }) => mass), Array.from({ length: stations.length + 2 }, () => 0.002));
  });

  it("turns the collar's leaf down along its whole stand", (): void => {
    const { topology } = cutShirt({ collar: { standHeight: 0.03, leafWidth: 0.05 } });
    const { folds, particles } = topology!;
    assert.ok(folds!.length > 0 && folds!.every(({ degrees }) => degrees === 180));
    const uses: Map<number, number> = new Map();
    for (const corner of folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
      uses.set(corner, (uses.get(corner) ?? 0) + 1);
    assert.deepEqual([...uses.values()].filter((count) => count !== 2), [1, 1]);
  });

  it("sews the chest pocket on by three sides", (): void => {
    const { overlays, topology } = cutShirt({ breastPocket: true });
    assert.deepEqual(overlays.map(({ panel, side, runs }) => [panel, side, runs.length]), [["left.front", "outer", 3]]);
    assert.equal(topology!.rims.filter(({ names }) => names.includes("breastPocket")).length, 1);
  });

  it("folds a sleeve that is rolled up on the cuff, on its seam or on the sleeve, all the way round", (): void => {
    const { left, band } = params();
    for (const [rolled, part] of [[band / 2, "cuff"], [band, "cuff"], [3 * band, "sleeve"]] as const) {
      const { folds, sites, topology } = cutShirt({ left: { ...left, rolled } });
      assert.equal(folds.length, 4);
      assert.ok(folds.every(({ panel, degrees }) => panel.endsWith(`.${part}`) && degrees === 180), `${rolled}`);
      assert.ok(sites.filter(({ id }) => id.includes("Cuff")).every(({ side }) => side === "inner"));
      // Both halves of a sleeve share one closed fold.
      const { particles } = topology!;
      const uses: Map<number, number> = new Map();
      for (const corner of topology!.folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
        uses.set(corner, (uses.get(corner) ?? 0) + 1);
      assert.ok([...uses.values()].every((count) => count === 2), `${rolled}`);
    }
    for (const rolled of [0, left.length]) {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ left: { ...left, rolled } })));
      assert.ok(!cut.success);
      assert.ok(cut.errors.some(({ path }) => path === "$.left.rolled"), JSON.stringify(cut.errors));
    }
  });

  it("refuses measures that cannot be a shirt", (): void => {
    const refused: [string, Partial<AutoMovieArchetypeShirt.IParams>][] = [
      ["a negative torso", { torso: -0.7 }],
      ["a zero density", { density: 0 }],
      ["a slope of ninety degrees", { slope: { front: 13, back: 90 } }],
      ["a button above the shirt", { stations: [0.1, 0.25, 5] }],
      ["a single segment", { segments: 1 }],
    ];
    for (const [name, change] of refused) {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
      assert.ok(!cut.success, name);
    }
  });

  it("draws the block by the author's own shares", (): void => {
    const { BLOCK } = AutoMovieArchetypeShirt;
    const { solution } = cutShirt({ block: { pitch: 0.95, deeper: 0.01, cap: { ...BLOCK.cap, height: 0.2 } } });
    assert.ok(Math.abs(solution["left.pitch"]! - 0.21 * 0.95) < 1e-12);
    assert.ok(Math.abs(solution.deeper! - 0.01) < 1e-12);
    // The arm's girth of 0.34 m with its ease.
    assert.ok(Math.abs(solution["left.capStart"]! - 0.34 * 0.2) < 1e-12);
    // What the author leaves out stays the block's.
    assert.equal(cutShirt({}).solution["left.pitch"], 0.21 * BLOCK.pitch);
  });

  it("draws the front neckline and both halves of the cap by the author's own shares", (): void => {
    const { BLOCK } = AutoMovieArchetypeShirt;
    type Point = { readonly x: number; readonly y: number };
    for (const own of [{}, {
      neck: { centre: 0.5, shoulder: 0.6 },
      cap: {
        ...BLOCK.cap, width: 0.85, pitch: { front: { x: 0.52, y: 0.35 }, back: { x: 0.57, y: 0.36 } },
        quadrants: [
          { offset: 0.02, before: 0.09, after: 0.14 }, { offset: 0.03, before: 0.14, after: 0.11 },
          { offset: 0.028, before: 0.11, after: 0.09 }, { offset: 0.012, before: 0.08, after: 0.07 },
        ] as const,
      },
    }]) {
      const { neck, cap }: AutoMovieArchetypeShirt.IBlock = { ...BLOCK, ...own };
      const { solution, pattern: { panels } } = cutShirt({ block: own });
      const run = (panel: string, id: string): readonly Point[] =>
        panels.find((one) => one.id === panel)!.edges.find((edge) => edge.id === id)!.points;

      // Square to a shoulder of 13 degrees, down to the neck's depth.
      const [side, bottom] = [run("left.front", "neck")[0]!, solution["front.neck"]!];
      const corner = side.x - (side.y - bottom) * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(13));
      const curve = [
        side,
        { x: side.x + neck.shoulder * (corner - side.x), y: side.y + neck.shoulder * (bottom - side.y) },
        { x: neck.centre * corner, y: bottom },
        { x: 0, y: bottom },
      ] as const;
      assert.ok(strayFromCubic(curve, [...run("left.front", "neck"), ...run("left.placket", "neck")]) < 1e-9);

      const [girth, tall] = [solution["left.girth"]!, solution["left.cap"]!];
      const top: Point = { x: 0, y: tall };
      const across = (share: number): number => share / 2 * (cap.width * girth + (1 - cap.width) / cap.height * tall);
      const underarm: Point = { x: across(1), y: 0 };
      // Each quadrant beside the middle of the chord from a pitch, with both handles along it.
      const quadrant = (i: number, pitch: Point, end: Point) => {
        const [x, y] = [pitch.x - end.x, pitch.y - end.y];
        const long: number = AutoMovieGeometryMath.hypot(x, y);
        const { offset, before, after } = cap.quadrants[i]!;
        const point: Point = {
          x: (pitch.x + end.x) / 2 - offset * girth * y / long, y: (pitch.y + end.y) / 2 + offset * girth * x / long,
        };
        const toward = (length: number): Point => ({ x: point.x + length * girth * x / long, y: point.y + length * girth * y / long });
        return { point, toward, before, after };
      };
      const place = ({ x, y }: AutoMovieArchetypeShirt.IShare): Point => ({ x: across(x), y: y * tall });
      const [front, back] = [place(cap.pitch.front), place(cap.pitch.back)];
      const [a, b, c, d] = [
        quadrant(0, front, underarm), quadrant(1, front, top), quadrant(2, back, top), quadrant(3, back, underarm),
      ];
      const flip = ({ x, y }: Point): Point => ({ x: -x, y });
      // Both halves are drawn on positive `X`, so the crown runs on over the centre line into the other's.
      const crown = [b.point, b.toward(-b.after), flip(c.toward(-c.before)), flip(c.point)] as const;
      for (const [panel, id, control, mirrored] of [
        ["right.front.sleeve", "cap", [underarm, underarm, a.toward(-a.before), a.point], false],
        ["right.front.sleeve", "cap.pitch", [a.point, a.toward(a.after), b.toward(b.before), b.point], false],
        ["right.front.sleeve", "cap.crown", crown, false],
        ["left.back.sleeve", "cap", [underarm, underarm, d.toward(-d.after), d.point], false],
        ["left.back.sleeve", "cap.pitch", [d.point, d.toward(d.before), c.toward(c.after), c.point], false],
        ["left.back.sleeve", "cap.crown", crown, true],
      ] as const) {
        const points = run(panel, id);
        assert.equal(points.length, params().segments + 1);
        assert.ok(strayFromCubic(control, mirrored ? points.map(flip) : points) < 1e-8, `${panel} ${id}`);
      }
    }
  });

  it("starts each sleeve along the arm, drawn up by what a bent arm does not take", (): void => {
    const { left } = params();
    const straight = cutShirt({}).placements;
    const { placements } = cutShirt({ left: { ...left, lowered: 20, forward: 15, reach: 0.55 } });
    for (const [side, out] of [["left", 1], ["right", -1]] as const)
      for (const face of ["front", "back"]) {
        for (const part of ["sleeve", "cuff"]) {
          const plain = straight[`${side}.${face}.${part}`]!;
          const bent = placements[`${side}.${face}.${part}`]!;
          assert.ok(nclose(plain.turn.z, out * 90, 1e-9) && nclose(bent.turn.z, out * 70, 1e-9), `${side} ${part}`);
          assert.ok(nclose(plain.turn.x!, 0, 1e-12) && nclose(bent.turn.x!, -15, 1e-12));
          // The sleeve of 0.62 m rises by the 0.07 m that the arm leaves.
          assert.ok(nclose(plain.pivot.y - bent.pivot.y, 0.07, 1e-9), `${side} ${part}`);
          assert.equal(bent.around, `${side}Arm`);
        }
      }
    const refused = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ left: { ...left, reach: 0.63 } })));
    assert.ok(!refused.success && refused.errors.some(({ path }) => path === "$.left.reach"), JSON.stringify(refused));
  });

  it("draws both ends of the collar's leaf by the author's own shares", (): void => {
    const { LEAF } = AutoMovieArchetypeShirt;
    const width = 0.05;
    for (const own of [undefined, { angle: 75, flare: 6, bend: 0.1, handle: 0.6, hinge: 0.45, roll: 0.25 }]) {
      const leaf: AutoMovieArchetypeShirt.ILeaf = { ...LEAF, ...own };
      const { edges } = cutShirt({ collar: { standHeight: 0.03, leafWidth: width, leaf: own } }).pattern.panels.find(({ id }) => id === "leaf")!;
      // Either half from the centre back out, seen as the right one.
      for (const [side, sign] of [["left", -1], ["right", 1]] as const) {
        const run = (id: string) => {
          const points = edges.find((edge) => edge.id === id)!.points.map(({ x, y }) => ({ x: sign * x, y }));
          return sign === 1 ? points : points.reverse();
        };
        const [seam, front, free] = [run(`bottom.${side}`), run(side), run(`top.${side}`)];
        const [end, tip] = [seam.at(-1)!, front.at(-1)!];
        const half: number = end.x;
        assert.ok(nclose(end.y, -leaf.bend * half, 1e-12), side);
        assert.ok(strayFromCubic([{ x: 0, y: 0 }, { x: leaf.handle * half, y: 0 }, end, end], seam) < 1e-9, side);
        const hinge = { x: leaf.hinge * half, y: width };
        const degrees = (from: typeof tip) => AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(tip.y - from.y, tip.x - from.x));
        assert.ok(nclose(degrees(end), leaf.angle, 1e-9) && nclose(degrees(hinge), leaf.flare, 1e-9), side);
        assert.ok(strayFromCubic([tip, tip, { x: (leaf.hinge + leaf.roll) * half, y: width }, hinge], free) < 1e-9, side);
      }
    }
  });

  it("lays the chest pocket's mouth where and as steeply as the author states", (): void => {
    for (const own of [{}, { centre: 0.48, angle: 6 }]) {
      const { centre, angle } = { ...AutoMovieArchetypeShirt.POCKET, ...own };
      const { overlays } = cutShirt({ breastPocket: own });
      const points = overlays[0]!.points;
      // Three sides are sewn on from one end of the mouth to the other.
      const [a, b] = [points[0]!, points.at(-1)!];
      assert.ok(nclose((a.x + b.x) / 2, 0.27 * centre, 1e-9), `${a.x} ${b.x}`);
      assert.ok(nclose((b.y - a.y) / (b.x - a.x), AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(angle)), 1e-9));
    }
  });

  it("sews on a chest pocket of the author's own width and depth", (): void => {
    const cut = cutShirt({ breastPocket: { width: 0.4, depth: 0.6 } });
    const { edges } = cut.pattern.panels.find(({ id }) => id === "breastPocket")!;
    const length = (run: string): number => {
      const { points } = edges.find(({ id }) => id === run)!;
      const [a, b] = [points[0]!, points.at(-1)!];
      return AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
    };
    // The front is 0.27 m wide at the chest and the armhole 0.2 m deep.
    assert.ok(Math.abs(length("mouth") - 0.27 * 0.4) < 1e-9, `${length("mouth")}`);
    assert.ok(Math.abs(length("inner") - 0.2 * 0.6) < 1e-9, `${length("inner")}`);
  });

  it("makes up the cuffs, the hem and the collar of the cloths its author states", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const plies = (change: Partial<AutoMovieArchetypeShirt.IParams>) => {
      const { pieces, finishes } = AutoMovieArchetypeShirt.draft(undefined, params({ collar, ...change }));
      const of = (id: string) => pieces.find((piece) => piece.id === id)!.plies;
      return [of("left.front.cuff"), of("left.placket"), of("leaf"), finishes!.find(({ opening }) => opening === "hem")!.plies];
    };
    assert.deepEqual(plies({}), [3, 3, 3, 3]);
    assert.deepEqual(plies({ plies: { cuff: 1, hem: 2, collar: 2 } }), [1, 3, 2, 2]);
  });

  it("binds the neck with the cloths of the cuffs only where nothing is sewn to it", (): void => {
    const neck = (change: Partial<AutoMovieArchetypeShirt.IParams>) =>
      AutoMovieArchetypeShirt.draft(undefined, params(change)).finishes!
        .flatMap(({ opening, plies }) => (opening === "neck" ? [plies] : []));
    assert.deepEqual(neck({ plies: { cuff: 2 } }), [2]);
    assert.deepEqual(neck({ collar: { standHeight: 0.03, leafWidth: 0.05 } }), []);
  });

  it("makes up the chest pocket of the cloths its author states", (): void => {
    const plies = (own?: Partial<AutoMovieArchetypeShirt.IPlies>) =>
      AutoMovieArchetypeShirt.draft(undefined, params({ breastPocket: true, plies: own })).finishes!
        .flatMap(({ opening, plies: count }) => (opening.startsWith("breastPocket") ? [[opening, count]] : []));
    assert.deepEqual(plies(), [["breastPocket", 2], ["breastPocket.mouth", 3]]);
    assert.deepEqual(plies({ pocket: 1, pocketMouth: 2 }), [["breastPocket", 1], ["breastPocket.mouth", 2]]);
  });

  it("reports the cap, collar and pocket dimensions in public path order", (): void => {
    const { BLOCK, POCKET, LEAF }: typeof AutoMovieArchetypeShirt = AutoMovieArchetypeShirt;
    // The cap's height is a divisor. A negative height violates its direction without losing the scale.
    const cut: ReturnType<typeof cutGarment> = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({
      block: { ...BLOCK, pitch: 0, cap: { ...BLOCK.cap, height: -0.1, width: 1.01 } },
      breastPocket: { ...POCKET, width: 0, depth: 0 },
      collar: { standHeight: 0, leafWidth: 0, leaf: LEAF },
    })));
    assertGarmentFields(cut, [
      "$.block.cap.height", "$.block.cap.width", "$.block.pitch",
      "$.breastPocket.depth", "$.breastPocket.width",
      "$.collar.leafWidth", "$.collar.standHeight", "$.left.shoulder", "$.right.shoulder",
    ]);
  });

  it("cuts a hem band with its own fabric when hemBand or hemFabric is stated", (): void => {
    const rib = { id: "rib-knit", density: 0.28, thickness: 0.0012, warp: 400, weft: 120, shear: 30, bending: 0.00004, damping: 0.02, friction: 0.5 } as const;
    const cut = cutShirt({ cuffFabric: rib, hemFabric: rib, hemBand: 0.05 });
    const ribbed = cut.pattern.panels.filter(({ fabric }) => fabric?.id === "rib-knit").map(({ id }) => id).sort();
    assert.deepEqual(ribbed, [
      "left.back.cuff", "left.back.hem", "left.front.cuff", "left.front.hem",
      "right.back.cuff", "right.back.hem", "right.front.cuff", "right.front.hem",
    ]);
    const bad = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ hemBand: 0 })));
    assert.ok(!bad.success);
    assert.ok(bad.errors.some(({ path }) => path === "$.hemBand"), JSON.stringify(bad.errors));
  });

  it("cuts a closed T-shirt with sewn front, short sleeves and no buttons", (): void => {
    const base = params();
    const tee: AutoMovieArchetypeShirt.IClosed = {
      ...base,
      closed: true,
      left: { ...base.left, length: 0.22, cuff: 0.34, passage: 0.3 },
      band: 0.02,
      stations: undefined,
    };
    const result = cutGarment(AutoMovieArchetypeShirt.draft(undefined, tee));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    assert.equal(result.value.closures.length, 0);
    assert.equal(result.value.solids, undefined);
    assert.deepEqual(result.value.sites.map(({ id }) => id).sort(), ["leftCuffEdge", "rightCuffEdge"]);
    assert.ok(result.value.seams.some(({ id }) => id === "front"));
  });

  it("replaces the shirt trim as a unit on a torso sewn to another garment", () => {
    const body = params();
    const style: AutoMovieArchetypeShirt.IStyle = {
      name: "bodice", closed: true, attachedWaist: true, sites: [],
      plies: { cuff: 2, hem: 2, placket: 1 },
    };
    const draft = AutoMovieArchetypeShirt.draft(undefined, {
      ...body, hemBand: -1, breastPocket: { width: -1 }, stations: [-1],
    }, style);
    assert.equal(draft.id, "bodice");
    assert.deepEqual(draft, AutoMovieArchetypeShirt.draft(undefined, body, style));
    assert.ok(draft.pieces.every(({ id }) => id !== "breastPocket" && !id.endsWith(".hem")));
    assert.deepEqual(draft.closures, []);
    assert.deepEqual(draft.sites, []);
    assert.deepEqual(draft.solids, []);
  });

  it("leaves unused sleeves and fasteners out of a scoped pullover but checks a band used for its hem", () => {
    const { cuffFabric: _cuff, ...body } = params();
    const { BLOCK } = AutoMovieArchetypeShirt;
    const vest = {
      ...body, closed: true as const, sleeveless: true as const, left: { shoulder: 0.19 },
      stations: [-1], allowance: { ...body.allowance, cuff: -1 },
      band: -0.01, block: { ...BLOCK, cap: { ...BLOCK.cap, height: 0, width: 2 } },
      button: { shape: { type: "sphere" as const, radius: -1 }, mass: -1 },
    };
    const block = AutoMovieArchetypeShirt.block(vest, { id: "pull" });
    const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "outer", parts: [block], density: body.density }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.deepEqual(cut.warnings ?? [], []);
    assert.deepEqual(cut.value.closures, []);
    assert.deepEqual(cut.value.solids ?? [], []);
    assert.deepEqual(cut.value.sites.map(({ id }) => id).sort(), ["pull.leftArmhole", "pull.rightArmhole"]);
    assert.ok(!Object.keys(cut.value.solution).some((name) => name.includes("cap") || name.includes("sleeve")));
    assert.deepEqual(Object.keys(block.ports).sort(), QUARTERS.map((key) => `hem.${key}`).sort());
    const rib = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.001 });
    const bad = cutGarment(AutoMovieArchetypeShirt.draft(undefined, { ...vest, hemFabric: rib }));
    assert.ok(!bad.success && bad.errors.some(({ path, value }) => path === "$.band" && value === -0.01));
  });

  it("cuts a sleeveless vest, either closed pullover or open with buttons and no sleeves", (): void => {
    const { left: _l, right: _r, band: _b, cuffFabric: _cf, stations, allowance, ...torso } = params();
    const vestBase = {
      ...torso,
      sleeveless: true as const,
      left: { shoulder: 0.19 },
      allowance: { seam: allowance.seam, neck: allowance.neck, hem: allowance.hem },
    };
    const closedVest = cutGarment(AutoMovieArchetypeShirt.draft(undefined, { ...vestBase, closed: true }));
    assert.ok(closedVest.success, closedVest.success ? "" : JSON.stringify(closedVest));
    assert.equal(closedVest.value.closures.length, 0);
    assert.equal(closedVest.value.solids, undefined);
    assert.deepEqual(closedVest.value.sites.map(({ id }) => id).sort(), ["leftArmhole", "rightArmhole"]);
    assert.ok(closedVest.value.pattern.panels.every(({ id }) => !id.endsWith(".sleeve") && !id.endsWith(".cuff")));
    const rims = closedVest.value.topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort();
    assert.deepEqual(rims, [["hem"], ["left.armhole"], ["neck"], ["right.armhole"]]);

    const openVest = cutGarment(AutoMovieArchetypeShirt.draft(undefined, { ...vestBase, stations }));
    assert.ok(openVest.success, openVest.success ? "" : JSON.stringify(openVest));
    assert.equal(openVest.value.closures.length, stations.length);
    assert.deepEqual(
      openVest.value.solids!.map(({ id }) => id).sort(),
      stations.map((_, i) => `button${i}`).sort(),
    );
    assert.deepEqual(
      openVest.value.sites.map(({ id }) => id).sort(),
      [...stations.map((_, i) => `button${i}`), "leftArmhole", "rightArmhole"].sort(),
    );
  });

  it("shifts piece placements by anchorDrop and preserves symbolic wearer landmark formulas", (): void => {
    const M = AutoMovieArchetypeGarmentMeasure;
    const anchorDrop = M.product([M.tan(18), 0.12]);
    const torso = M.sum([M.difference(M.wearerJoint("neck", "y"), 1.02), 0.2]);
    const depth = M.most([0.2, 0.18]);
    const length = M.wearerDistance("leftUpperArm", "leftHand");
    const station = M.product([0.5, torso]);
    const declaration = AutoMovieArchetypeShirt.draft(undefined, {
      left: {
        shoulder: 0.2, arm: 0.3, ease: 0.06, length, cuff: 0.24,
        passage: 0.22, lowered: 45, forward: 10, reach: M.difference(length, 0.05),
      },
      chest: quarters(0.25), chestEase: quarters(0.02),
      hip: quarters(0.24), hipEase: quarters(0.02),
      levels: [],
      allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
      density: 0.15, torso, anchorDrop, depth, slope: { front: 18, back: 18 },
      halfNeck: 0.075, frontDrop: 0.08, backDrop: 0.02,
      placket: 0.015, band: 0.05, stations: [station], segments: 8,
    });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "anchor.drop")?.value, anchorDrop);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "torso")?.value, torso);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "depth")?.value, depth);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "left.length")?.value, length);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "station.0")?.value, station);
    for (const piece of declaration.pieces) {
      const y = piece.placement?.translation.y;
      assert.ok(typeof y === "object" && y !== null && y.plus?.["anchor.drop"] === -1, piece.id);
    }
  });
});
