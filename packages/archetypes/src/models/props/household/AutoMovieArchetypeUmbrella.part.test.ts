import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUmbrella as Umbrella } from "./AutoMovieArchetypeUmbrella";

/** The Classic: its notch, the ring of its hinges and the angle and the way out of an open rib. */
const [NOTCH, HUB, OPEN, RUN] = [0.81, 0.012, (75 * Math.PI) / 180, 0.6 - 0.012] as const;
const RIB: number = RUN / Math.sin(OPEN);

/** Between a stretcher's pins, and from the notch to its pin on the rib. */
const [ROD, CRANK] = [0.35 * RIB, 0.3 * RIB] as const;

/** The rows of the rib's law may miss a rod by a hundredth of a millimetre. */
const LINKED: number = 2e-5;

test.each([
  ["classic", false, 0.66, 0.84],
  ["exec", true, 0.91, 0.955],
] as const)("stands the %s on its handle", (model, open, kg, length) =>
  assertObjectPart(Umbrella.part({ model, open }), {
    kg,
    size: [undefined, length, undefined],
    bare: ["runner"],
  }));

test("opens an umbrella by its runner, which each rib follows through its stretcher", () => {
  const part: IAutoMoviePartAssembly = Umbrella.part();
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
  const part: IAutoMoviePartAssembly = Umbrella.part({ open: true });
  assert.ok(!("canopy" in (Umbrella.part().sites ?? {})), "a furled one has no canopy to stand on");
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

test("stretches the cloth of an umbrella with its ribs", () => {
  const part: IAutoMoviePartAssembly = Umbrella.part();
  readObjects({ umbrella: part }, ({ compiler }) => {
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("umbrella", { ports: [], controls: ["runner", "canopySpread", "canopyDrop", "sleeveDrop"] }),
    );
    try {
      const { values } = requireArchetypeFixture(reader.pose({ runner: strokeOf(compiler, "umbrella") }));
      // Furled, the cloth is a sleeve 16 mm wide round the ribs, and open it reaches over them.
      const [cover, height] = [0.016, Math.cos(OPEN)] as const;
      for (const [channel, size] of [
        ["canopySpread", (cover + RUN) / cover],
        ["canopyDrop", height],
        ["sleeveDrop", (height * cover) / (cover + RUN)],
      ] as const)
        assert.ok(
          Math.abs(1 + values[channel]! - size) <= 1e-2 * size + 1e-3,
          `${channel}: ${values[channel]} for ${size}`,
        );
    } finally {
      reader.close();
    }
  });
});

test("gives an umbrella as many ribs as its build has", () => {
  const { controls } = Umbrella.part({ build: { ribs: 5 } });
  assert.deepEqual(
    Object.keys(controls ?? {}).filter((name) => /^rib\d+$/.test(name)),
    ["rib0", "rib1", "rib2", "rib3", "rib4"],
  );
});

test.each([5, 16])("samples the laws of one rib alone in an umbrella of %d", (ribs) => {
  // Each coupling but a plain sum becomes a table of its own.
  const sampled = Umbrella.part({ build: { ribs } }).rig?.couplings?.filter(
    ({ type }) => type !== "sum",
  );
  // The rib, its stretcher and three sizes of the cloth.
  assert.equal(sampled?.length, 5);
});

/** How far the runner of a compiled umbrella goes, metres. */
function strokeOf(
  compiler: Parameters<Parameters<typeof readObjects>[1]>[0]["compiler"],
  id: string,
): number {
  const joints = requireArchetypeFixture(
    compiler.model.product({ type: "reference", target: "part-model", id }, { type: "joints" }),
  );
  const runner = joints.find((joint) => joint.id === "runner");
  assert.ok(runner !== undefined, `${id} has a runner joint`);
  assert.equal(runner.axes.length, 1, `${id} runner has one axis`);
  const [axis] = runner.axes;
  assert.ok(axis !== undefined && axis.range !== null, `${id} runner has a bounded stroke`);
  const most: number = axis.range[1];
  assert.ok(typeof most === "number" && Number.isFinite(most), `${id} runner stroke is numeric`);
  return most;
}
