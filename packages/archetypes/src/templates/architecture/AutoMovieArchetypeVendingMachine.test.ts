import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLocalFrame } from "../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

const FRONT = 0.4065;

test("stands either listed vending machine about the origin with its controls on the +X side", (): void => {
  for (const [params, width] of [
    [{}, 0.895],
    [{ model: "Merchant 6" }, 1.18],
  ] as const)
    readPart(AutoMovieArchetypeVendingMachine.part(params), (machine) => {
      const x = 0.5 * width;
      machine.spans([-x, 0, -FRONT], [x, 1.83, FRONT]);
      assert.ok(Math.abs(machine.weigh().mass - 300) <= 1e-6);
      machine.stands("front", [0, 0.915, FRONT], [0, 0, 1]);
      machine.stands("side", [x, 0.915, 0], [1, 0, 0]);
      // The column of controls is 0.25 m wide.
      machine.stands("face", [x - 0.125, 1.45, FRONT - 0.005], [0, 0, 1]);
      for (const [slot, y] of [
        ["noteSlot", 1.35],
        ["cardReader", 1.05],
        ["coinSlot", 0.97],
      ] as const)
        machine.stands(slot, [x - 0.125, y, FRONT], [0, 0, 1]);
      // From a wall of 3 cm to the controls.
      machine.stands("bin", [-0.11, 0.25, FRONT - 0.175], [0, 1, 0]);
      machine.stands("tray1", [-0.11, 0.62, 0.5 * (0.03 - 0.17)], [0, 1, 0]);
      machine.stands("tray6", [-0.11, 0.62 + (5 / 6) * 1.2, 0.5 * (0.03 - 0.17)], [0, 1, 0]);
    });
});

test("swings the flap of a vending machine into its bin", (): void =>
  readPart(AutoMovieArchetypeVendingMachine.part(), (machine) => {
    // The flap hangs by its upper inner edge at 0.45 m and is 0.197 m tall and 1 cm thick.
    machine.stands("flapFace", [-0.095, 0.3515, FRONT], [0, 0, 1]);
    const [sine, cosine] = [Math.sin((70 * Math.PI) / 180), Math.cos((70 * Math.PI) / 180)];
    machine.shifts("flapFace", { flap: 70 }, [
      0,
      0.0985 - 0.0985 * cosine - 0.01 * sine,
      0.01 * cosine - 0.0985 * sine - 0.01,
    ]);
    machine.refuses({ flap: 70.1 }, { flap: -0.1 });
  }));

test("presses each key of a vending machine flush with its front", (): void =>
  readPart(AutoMovieArchetypeVendingMachine.part(), (machine) => {
    machine.stands("key1Face", [0.2925, 1.245, FRONT], [0, 0, 1]);
    machine.shifts("key1Face", { key1: 0.002 }, [0, 0, -0.002]);
    machine.shifts("key2Face", { key1: 0.002 }, [0, 0, 0]);
    machine.refuses({ key1: 0.0021 });
  }));

test("empties the trays of a vending machine without goods", (): void =>
  readPart(
    AutoMovieArchetypeVendingMachine.part({
      build: { goods: { columns: 0, width: 0.06, height: 0.14, depth: 0.04 } },
    }),
    (machine) => machine.stands("tray1", [-0.11, 0.62, -0.07]),
  ));

test("refuses a vending machine narrower than its controls", (): void =>
  refusePart(AutoMovieArchetypeVendingMachine.part({ width: 0.3 }), /positive/));

test("places every keyed packet on its tray and removes the goods when either count vanishes", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [levels, lanes, centres] of [
      [2, 2, [-0.29, 0.07]],
      [2, 3, [-0.35, -0.11, 0.13]],
      [2, 0, []],
      [0, 3, []],
      [2, 1.5, []],
      [-1, 3, []],
    ] as const) {
      const machine = AutoMovieArchetypeVendingMachine.part({
        width: 1,
        build: {
          trays: { ...AutoMovieArchetypeVendingMachine.BUILD.trays, count: levels },
          goods: { columns: lanes, width: 0.06, height: 0.14, depth: 0.04 },
        },
      });
      const result = buildPart(compiler, machine);
      assert.deepEqual(result.told, levels < 0 ? [["trays", levels]] : lanes === 1.5 ? [["lanes", lanes]] : []);
      assert.deepEqual(result.sites.filter((id) => /^tray\d+$/.test(id)),
        levels === 2 ? ["tray1", "tray2"] : []);
      assert.ok(result.sites.includes("key1Face") && result.sites.includes("bin"));
      const packets = result.model.parts.filter(({ id }) => id.includes("packets"));
      assert.equal(packets.length, 2 * centres.length);
      if (centres.length === 0) continue;
      const reader = requireArchetypeFixture(compiler.model.prepare(
        { target: "part-model", id: "thing" }, { tables: ["extent"], sites: [] },
      ));
      // The bay runs from -0.47 to 0.25. The 12 cm chute starts 5 cm inside the front.
      for (const [tray, top] of [[1, 0.62], [2, 1.22]] as const) {
        for (let lane = 0; lane < centres.length; ++lane) {
          const x: number = centres[lane]!;
          const key: string = `tray${tray}lane${lane + 1}`;
          const packet = packets.filter(({ id }) => id.includes(key));
          assert.equal(packet.length, 1, key);
          for (const [axis, low, high] of [
            ["x", x - 0.03, x + 0.03],
            ["y", top, top + 0.14],
            ["z", 0.1965, 0.2365],
          ] as const) {
            const span = archetypeExtent(reader, axis, [packet[0]!.id]);
            assertNear(span.low, low, key + " lower " + axis);
            assertNear(span.high, high, key + " upper " + axis);
          }
        }
      }
    }
  } finally {
    compiler.close();
  }
});

test("cycles the packet palette across compiled lanes and scales occurrences with lanes and trays", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const make = (levels: number, lanes: number) => AutoMovieArchetypeVendingMachine.part({
      width: 1,
      packetColors: ["#aa0000", "#00aa00", "#0000aa"],
      build: {
        trays: { ...AutoMovieArchetypeVendingMachine.BUILD.trays, count: levels },
        goods: { columns: lanes, width: 0.06, height: 0.14, depth: 0.04 },
      },
    });
    for (const [levels, lanes] of [[2, 5], [2, 10], [4, 5], [1, 5], [2, 0], [0, 5]] as const) {
      const result = buildPart(compiler, make(levels, lanes));
      assert.deepEqual(result.told, []);
      const packets = result.model.parts.filter(({ id }) => id.includes("packets"));
      assert.equal(packets.length, levels * lanes);
    }
    const base = AutoMovieArchetypeVendingMachine.part({ width: 1, packetColors: ["#aa0000", "#00aa00", "#0000aa"] });
    for (const [id, count] of [["body-packets", 0], ["body-packets-1", 0], ["body-packets-2", 0]] as const) {
      const use = base.uses[id]!;
      assert.equal(use.part.type, "leaf");
      assert.equal(use.copies?.length, count);
    }
    const result = buildPart(compiler, make(2, 5));
    const packets = result.model.parts.filter(({ id }) => id.includes("packets"));
    const colourOf = (tray: number, lane: number): string => {
      const part = packets.find(({ id }) => id.includes(`tray${tray}lane${lane}`));
      assert.ok(part, `tray${tray}lane${lane}`);
      const material = result.model.materials.find(({ id }) => id === part.material);
      assert.ok(material, part.material ?? "no material");
      return material.baseColor.hex ?? "";
    };
    const expected = ["#aa0000", "#00aa00", "#0000aa", "#aa0000", "#00aa00"];
    for (let lane = 1; lane <= 5; ++lane) assert.equal(colourOf(1, lane), expected[lane - 1]);
    for (let lane = 1; lane <= 5; ++lane) assert.equal(colourOf(2, lane), expected[lane - 1]);
  } finally {
    compiler.close();
  }
});

test("wires custom colors, packetColors and specimen sizing onto a vending machine declaration", (): void => {
  const custom = AutoMovieArchetypeVendingMachine.part({
    colors: {
      cabinet: "#112233",
      trim: "#223344",
      glass: "#334455",
      display: "#445566",
      key: "#556677",
      tray: "#667788",
    },
    packetColors: ["#778899"],
  });
  const colorOf = (id: string) => {
    const part = custom.uses[id]?.part;
    return part && "element" in part ? part.element.color : undefined;
  };
  assert.equal(colorOf("body-left"), "#112233");
  assert.equal(colorOf("body-binFloor"), "#223344");
  assert.equal(colorOf("flap-leaf"), "#223344");
  assert.equal(colorOf("body-window"), "#334455");
  assert.equal(colorOf("body-display"), "#445566");
  assert.equal(colorOf("body-packets"), "#778899");
  const keyCap = custom.groups?.[0]?.each?.groups?.[0]?.each?.uses?.["key{column.number}-cap"]?.part;
  assert.equal(keyCap && "element" in keyCap ? keyCap.element.color : undefined, "#556677");
  const trayUse = custom.groups?.[1]?.each?.uses?.["body-tray{level}"]?.part;
  assert.equal(trayUse && "element" in trayUse ? trayUse.element.color : undefined, "#667788");

  const published = AutoMovieArchetypeVendingMachine.part();
  const specimen = AutoMovieArchetypeVendingMachine.part({ sizes: "specimen", width: 0.75, depth: 0.7, mass: 220 });
  assert.ok(published.draw && "bands" in published.draw && published.draw.bands !== undefined);
  assert.ok(specimen.draw && (!("bands" in specimen.draw) || specimen.draw.bands === undefined));
  assert.equal(specimen.draw?.limits?.height?.required, true);

  const cycled = AutoMovieArchetypeVendingMachine.part({ packetColors: ["#aa0000", "#00aa00", "#0000aa"] });
  const leafColor = (id: string) => {
    const part = cycled.uses[id]?.part;
    return part && "element" in part ? part.element.color : undefined;
  };
  assert.equal(leafColor("body-packets"), "#aa0000");
  assert.equal(leafColor("body-packets-1"), "#00aa00");
  assert.equal(leafColor("body-packets-2"), "#0000aa");
  const laneGroups = cycled.groups?.[1]?.each?.groups?.[0]?.each?.groups;
  assert.equal(laneGroups?.length, 3);
  assert.ok(laneGroups?.every((g) => g.enabled !== undefined));
});

test("keeps packet definition work bounded by palette size while occurrences grow", () => {
  const vendingWork = (palette: readonly [string, ...string[]], lanes: number) => {
    const work = { compile: 0, forms: 0 };
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "partModel.compile") work.compile += 1;
        if (type === "execute" && name === "partModel.forms") work.forms += 1;
      },
    });
    const part = AutoMovieArchetypeVendingMachine.part({
      width: 1,
      packetColors: palette,
      build: {
        trays: { ...AutoMovieArchetypeVendingMachine.BUILD.trays, count: 2 },
        goods: { columns: lanes, width: 0.06, height: 0.14, depth: 0.04 },
      },
    });
    requireArchetypeFixture(compiler.parts.replace([
      AutoMovieArchetypePart.model("vending", AutoMovieArchetypePart.use(part)),
    ]));
    requireArchetypeFixture(compiler.parts.appearance("vending"));
    const features = compiler.model.product({ target: "part-model", id: "vending" }, { type: "features" });
    return { ...work, features: features.success ? features.value.length : -1 };
  };
  const palette = ["#aa0000", "#00aa00", "#0000aa"] as const;
  const single = vendingWork(["#aa0000"], 5);
  const base = vendingWork(palette, 5);
  const moreLanes = vendingWork(palette, 10);
  const moreColors = vendingWork(["#aa0000", "#00aa00", "#0000aa", "#ffff00", "#00ffff"] as const, 5);
  const paletteBound = single.compile + (palette.length - 1);
  assert.ok(base.compile <= paletteBound && base.forms <= single.forms + palette.length - 1, JSON.stringify({ single, base }));
  assert.ok(moreLanes.compile <= paletteBound && moreLanes.forms <= single.forms + palette.length - 1, JSON.stringify({ single, moreLanes }));
  assert.ok(moreColors.compile <= single.compile + 4 && moreColors.forms <= single.forms + 4, JSON.stringify({ single, moreColors }));
  assert.equal(moreLanes.features - single.features, 10, "doubling lanes adds ten packet occurrences");
  assert.equal(base.features, single.features, "palette colors add no occurrences");
  // Matched unoptimized control: the same twenty packets at the same places and within-tray
  // palette order, built as twenty distinct packet models instead of three shared definitions.
  const controlWork = { compile: 0, forms: 0 };
  using control = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "partModel.compile") controlWork.compile += 1;
      if (type === "execute" && name === "partModel.forms") controlWork.forms += 1;
    },
  });
  const trayTops = [0.62, 1.22] as const;
  const models = Array.from({ length: 20 }, (_, index) => {
    const tray = Math.floor(index / 10);
    const lane = index % 10;
    const x = -0.47 + ((lane + 0.5) / 10) * 0.72;
    const y = trayTops[tray]! + 0.07;
    return {
      x, y,
      model: AutoMovieArchetypePart.model(`packet-${index}`, AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.06, height: 0.14, depth: 0.04 },
          material: "cardboard",
          color: palette[lane % palette.length]!,
          roughness: 0.95,
          weight: { type: "allocated", share: 0.07 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]), "base") },
      }))),
    };
  });
  const uses = Object.fromEntries(models.map(({ model }, index) => [
    `packet${index}`,
    AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: model.id }),
  ]));
  const ports = Object.fromEntries(models.map(({ x, y }, index) => [
    `packet${index}`,
    AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([x, y, 0.2165], [0, 0, 0, 1]), "support"),
  ]));
  const frame = AutoMovieArchetypePart.frame(ports);
  const joins = Object.fromEntries(models.map((_, index) => [
    `packet${index}`,
    AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `packet${index}`), AutoMovieArchetypePart.ref(`packet${index}`, "origin")),
  ]));
  requireArchetypeFixture(control.parts.replace([
    ...models.map(({ model }) => model),
    AutoMovieArchetypePart.model("control", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
      joins,
      totalKg: 300,
    }))),
  ]));
  const scene = requireArchetypeFixture(control.parts.appearance("control"));
  assert.equal(scene.parts.length, 20);
  assert.ok(controlWork.compile > paletteBound, `control compiled ${controlWork.compile}, bound ${paletteBound}`);
});
