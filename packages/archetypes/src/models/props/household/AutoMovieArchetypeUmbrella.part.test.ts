import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";

/** The Classic: its notch, the ring of its hinges and the angle and the way out of an open rib. */
const [NOTCH, HUB, OPEN, RUN] = [0.81, 0.012, (75 * Math.PI) / 180, 0.6 - 0.012] as const;
const RIB: number = RUN / Math.sin(OPEN);

/** Between a stretcher's pins, and from the notch to its pin on the rib. */
const [ROD, CRANK] = [0.35 * RIB, 0.3 * RIB] as const;

/** The rows of the rib's law may miss a rod by a hundredth of a millimetre. */
const LINKED: number = 2e-5;

test("draws the umbrella rib to the stated canopy radius at two openings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const opening of [60, 75]) {
      const umbrella = AutoMovieArchetypeUmbrella.create({ ...AutoMovieArchetypeUmbrella.REFERENCE, model: "classic", build: { opening } });
      const { dimensions } = requireArchetypeFixture(compiler.model.compile(umbrella)).model;
      const run = dimensions.rib! * Math.sin(opening * Math.PI / 180);
      assert.ok(Math.abs(run - RUN) < 1e-9, `rib run at ${opening} degrees`);
    }
  } finally {
    compiler.close();
  }
});

test.each([
  ["classic", false, 0.66, 0.84],
  ["exec", true, 0.91, 0.955],
] as const)("stands the %s on its handle", (model, open, kg, length) =>
  assertObjectPart(AutoMovieArchetypeUmbrella.part({ model, open }), {
    kg,
    size: [undefined, length, undefined],
    bare: ["runner"],
  }));

test("opens an umbrella by its runner, which each rib follows through its stretcher", () => {
  const part: IAutoMoviePartAssembly = AutoMovieArchetypeUmbrella.part();
  readObjects({ umbrella: part }, ({ compiler, port }) => {
    const most: number = strokeOf(compiler, "umbrella");
    // Two sides of the triangle over the shaft give the way of the runner.
    const across: number = CRANK * Math.sin(OPEN);
    const opened: number = CRANK * Math.cos(OPEN) + Math.sqrt(ROD ** 2 - across ** 2);
    assert.ok(Math.abs(most - (CRANK + ROD - opened)) <= 1e-9, `${most} m`);
    const rib = port("umbrella", "joint:rib0", { runner: most });
    assertTriple(rib.at, [0, NOTCH, HUB], "hinge of the front rib");
    assertTriple(rib.along, [0, Math.sin(OPEN), Math.cos(OPEN)], "turn of the front rib", 1e-4);
    for (const index of [0, 1, 4, 7]) {
      const [x, z] = [Math.sin((index * Math.PI) / 4), Math.cos((index * Math.PI) / 4)];
      for (const share of [0, 0.4, 1]) {
        const pin = port("umbrella", `joint:stretcher${index}`, { runner: share * most });
        const lug = [HUB * x, NOTCH - CRANK - ROD + share * most, HUB * z] as const;
        const way = [lug[0] - pin.at[0], lug[1] - pin.at[1], lug[2] - pin.at[2]] as const;
        const length: number = Math.hypot(...way);
        assert.ok(Math.abs(length - ROD) <= LINKED, `rod ${index} at ${share}: ${length} m`);
        assertTriple(
          pin.along,
          [way[0] / length, way[1] / length, way[2] / length],
          `stretcher ${index} at ${share}`,
          2e-3,
        );
      }
    }
  });
});

test("closes an umbrella that rests open, with the rain's place on its canopy", () => {
  const part: IAutoMoviePartAssembly = AutoMovieArchetypeUmbrella.part({ open: true });
  const furled = AutoMovieGeometryModel.expandPartGroups(AutoMovieArchetypeUmbrella.part(), (e) => assert.fail(e.reason));
  assert.ok(!("canopy" in (furled.sites ?? {})), "a furled one has no canopy to stand on");
  readObjects({ umbrella: part }, ({ compiler, site, port, extent }) => {
    assertTriple(site("umbrella", "canopy").at, [0, NOTCH, 0], "canopy");
    assertTriple(site("umbrella", "canopy").out, [0, 1, 0], "way of the canopy");
    const { max } = extent("umbrella");
    // The cloth lies over the ribs, whose ends stand 0.6 m from the shaft.
    assert.ok(max.x >= 0.6 && max.x <= 0.61, `cloth reaches ${max.x}`);
    const shut = port("umbrella", "joint:stretcher0", { runner: strokeOf(compiler, "umbrella") }).at;
    assert.ok(shut[2] < HUB + 0.002, `a closed rib stands ${shut[2]} from the shaft`);
    assert.ok(Math.abs(shut[1] - (NOTCH - CRANK)) <= 1e-4, `and hangs to ${shut[1]}`);
  });
});

test.each([false, true])("stretches the cloth of an umbrella with its ribs from open=%s", (open) => {
  const part = AutoMovieArchetypeUmbrella.part({ open, colors: { canopy: "#146594" } });
  readObjects({ umbrella: part }, ({ compiler, port }) => {
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("umbrella", { ports: [], controls: ["runner"] }),
    );
    try {
      const look = requireArchetypeFixture(compiler.parts.appearance("umbrella"));
      assert.ok(look.materials.some(({ baseColor }) => baseColor.hex === "#146594"));
      assert.ok(reader.webs);
      const stroke = strokeOf(compiler, "umbrella");
      for (const share of [0, 0.4, 1, 0]) {
        const state = { runner: share * stroke };
        const meshes: readonly IAutoMovieMesh[] = Object.values(requireArchetypeFixture(reader.webs(state)));
        assert.equal(meshes.length, 1);
        const { positions } = meshes[0]!;
        const points = Array.from({ length: positions.length / 3 }, (_, i) => [
          positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!,
        ] as const);
        const attached = (x: number, y: number, z: number) =>
          assert.ok(points.some(([a, b, c]) => Math.hypot(a - x, b - y, c - z) < 1e-8),
            `cloth at ${x},${y},${z} on stroke ${share}`);
        attached(0, NOTCH + 0.004, 0);
        // The pin lies 30 percent down the rib. Cloth runs 2 mm outside the axis.
        for (let i = 0; i < 8; ++i) {
          const angle = i * Math.PI / 4;
          const x = Math.sin(angle);
          const z = Math.cos(angle);
          const pin = port("umbrella", `joint:stretcher${i}`, state).at;
          const run = (pin[0] * x + pin[2] * z - HUB) / 0.3;
          const drop = (NOTCH - pin[1]) / 0.3;
          const outer = HUB + 0.002 * drop / RIB;
          const height = NOTCH + 0.002 * run / RIB;
          attached(outer * x, height, outer * z);
          attached((outer + run) * x, height - drop, (outer + run) * z);
          if (share === 0) {
            assert.ok(Math.abs(run - (open ? RUN : 0)) < 1e-9);
            assert.ok(Math.abs(drop - RIB * (open ? Math.cos(OPEN) : 1)) < 1e-9);
          }
        }
      }
    } finally {
      reader.close();
    }
  });
});

test("gives an umbrella as many ribs as its build has", () => {
  const { controls } = AutoMovieArchetypeUmbrella.part({ build: { ribs: 5 } });
  assert.deepEqual(
    Object.keys(controls ?? {}).filter((name) => /^rib\d+$/.test(name)),
    ["rib0", "rib1", "rib2", "rib3", "rib4"],
  );
});

test.each([5, 16])("samples the laws of one rib alone in an umbrella of %d", (ribs) => {
  // Each coupling but a plain sum becomes a table of its own.
  const umbrella = AutoMovieGeometryModel.expandPartGroups(
    AutoMovieArchetypeUmbrella.part({ build: { ribs } }), (e) => assert.fail(e.reason),
  );
  const count = (source: IAutoMoviePartAssembly): number => {
    const part = AutoMovieGeometryModel.expandPartGroups(source, (e) => assert.fail(e.reason));
    return (part.rig?.couplings?.filter(({ type }) => type !== "sum").length ?? 0) +
      Object.values(part.uses).reduce((sum, use) =>
        sum + (use.part.type === "assembly" ? count(use.part) : 0), 0);
  };
  const sampled = count(umbrella);
  const drawn = umbrella.uses.drawn!.part;
  assert.ok(drawn.type === "assembly");
  const frame = AutoMovieGeometryModel.expandPartGroups(drawn, (e) => assert.fail(e.reason));
  assert.equal(frame.webs?.canopy?.lines.length, ribs);
  assert.equal(frame.rig?.couplings?.filter(({ type }) => type === "sum").length, 2 * (ribs - 1));
  // The rib and its stretcher. No size channel or scale law drives the cloth.
  assert.equal(sampled, 2);
  assert.deepEqual(Object.keys(umbrella.controls ?? {}).filter((name) => /canopy|sleeve/.test(name)), []);
});

/** How far the runner of a compiled umbrella goes, metres. */
function strokeOf(
  compiler: Parameters<Parameters<typeof readObjects>[1]>[0]["compiler"],
  id: string,
): number {
  const joints = requireArchetypeFixture(
    compiler.model.product({ type: "reference", target: "part-model", id }, { type: "joints" }),
  );
  const runner = joints.find((joint) => /^(?:drawn:)*runner$/.test(joint.id));
  assert.ok(runner !== undefined, `${id} has a runner joint`);
  assert.equal(runner.axes.length, 1, `${id} runner has one axis`);
  const [axis] = runner.axes;
  assert.ok(axis !== undefined && axis.range !== null, `${id} runner has a bounded stroke`);
  const most: number = axis.range[1];
  assert.ok(typeof most === "number" && Number.isFinite(most), `${id} runner stroke is numeric`);
  return most;
}

test("the canopy, handle and measured mass change independently on an open umbrella", () => {
  const base = { open: true, canopy: 1, gripDiameter: 0.032, kg: 0.54 };
  const parts = {
    plain: AutoMovieArchetypeUmbrella.part(base),
    wide: AutoMovieArchetypeUmbrella.part({ ...base, canopy: 1.3 }),
    thick: AutoMovieArchetypeUmbrella.part({ ...base, gripDiameter: 0.048 }),
    heavy: AutoMovieArchetypeUmbrella.part({ ...base, kg: 0.8 }),
  };
  readObjects(parts, ({ compiler, extent, site, weigh }) => {
    for (const id of Object.keys(parts)) {
      const sites = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "affordances" },
      ));
      assertNear(sites.find(({ id }) => id === "grip")!.aperture!, id === "thick" ? 0.048 : 0.032, id);
      assertNear(weigh(id).mass, id === "heavy" ? 0.8 : 0.54, id);
      assertTriple(site(id, "canopy").at, [0, NOTCH, 0], id);
      assertTriple(site(id, "grip").at, site("plain", "grip").at, id);
      const radius = id === "wide" ? 0.65 : 0.5;
      const { min, max } = extent(id);
      assert.ok(max.x >= radius && max.x <= radius + 0.002, id);
      assert.ok(min.x <= -radius && min.x >= -radius - 0.002, id);
    }
  });
});
