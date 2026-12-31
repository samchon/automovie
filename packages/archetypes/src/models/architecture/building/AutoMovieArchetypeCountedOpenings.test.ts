import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrawbridge } from "../structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";
import { AutoMovieArchetypeSaloonDoor } from "./AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeWindow } from "./AutoMovieArchetypeWindow";
import { AutoMovieArchetypeSectionalDoor } from "./AutoMovieArchetypeSectionalDoor";

test("enforces both strike gaps, both jamb gaps and the meeting gap at the opening", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { frame: 0.0625, strike: 0.0078125 };
    const jambs = { jamb: 0.03125, meeting: 0.0625 };
    const framed = (thickness: number) => AutoMovieArchetypePart.model("framed", AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({
      width: 1, height: 2.2, mass: 42, thickness, build: frame,
    })));
    const paired = (opening: number) => AutoMovieArchetypePart.model("paired", AutoMovieArchetypePart.use(AutoMovieArchetypeSaloonDoor.part({
      opening, gap: 0.3, mass: 14, build: jambs,
    })));
    assert.ok(compiler.model.compile(framed(0.04)).success);
    assert.ok(compiler.model.compile(paired(1.5)).success);
    for (const [declaration, dimension, at] of [
      [framed(0.046875), "thickness", 0.046875],
      [paired(0.125), "opening", 0.125],
    ] as const) {
      const rejected = compiler.model.compile(declaration);
      assert.ok(!rejected.success);
      assert.ok(rejected.errors.some(({ segments, value }) =>
        segments.at(-1) === dimension && value === at), JSON.stringify(rejected.errors));
    }
  } finally {
    compiler.close();
  }
});

test("reserves the third rail only on the axis shared by two sashes", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const kind of ["hung", "sliding", "casement"] as const) {
      const build = { rail: 0.125 };
      const motion = kind === "casement" ? { swing: 80 } : { travel: 0.15 };
      const width = kind === "sliding" ? 0.375 : 0.25;
      const height = kind === "hung" ? 0.375 : 0.25;
      const params = { kind, width, height, mass: 18, build, ...motion };
      for (const declaration of [
        AutoMovieArchetypeWindow.create(params),
        AutoMovieArchetypePart.model("window", AutoMovieArchetypePart.use(AutoMovieArchetypeWindow.part(params))),
      ]) {
        const rejected = compiler.model.compile(declaration);
        assert.ok(!rejected.success);
        for (const [name, size] of [["width", width], ["height", height]] as const)
          assert.ok(rejected.errors.some(({ segments, value }) =>
            segments.at(-1) === name && value === size), JSON.stringify(rejected.errors));
      }
    }
  } finally {
    compiler.close();
  }
});

/** Ask a second assembly for each capability independently, even after a refused draw. */
function demandFindings(
  compiler: AutoMovieCompiler,
  filling: IAutoMoviePartAssembly,
  demand: IAutoMoviePartSlot.IDemand,
): string[] {
  const installed = AutoMovieArchetypePart.assemble({
    base: "opening",
    uses: { opening: AutoMovieArchetypePart.use(filling, { slot: { demand } }) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("opening", "base") },
  });
  const result = compiler.model.compile(AutoMovieArchetypePart.model("installed", AutoMovieArchetypePart.use(installed)));
  assert.ok(result.value);
  return result.success ? [] : result.errors.map(({ segments }) =>
    segments.slice(segments.includes("demand") ? -2 : -1).join("."),
  ).sort();
}

test("withdraws the deck port and site together while the bare leaf still turns", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const demand = {
      ports: { top: {}, toe: {} },
      sites: { top: {}, toe: {}, heel: {} },
      controls: { leaf: { unit: "degrees" } },
    } as const;
    for (const planks of [8, 0, 1.5, -1, 0x1_0000_0000]) {
      const params = { length: 4.25, pin: 0.25, build: { planks, joint: 0.008 } };
      const bridge = AutoMovieArchetypeDrawbridge.part(params);
      const result = buildPart(compiler, bridge);
      const accepted = planks === 8;
      assert.deepEqual(result.told, accepted ? [] : [["planks", planks]]);
      assert.equal(result.sites.includes("top"), accepted);
      assert.ok(result.parts.some((name) => name.includes("middleBeam")));
      assert.equal(result.parts.some((name) => name.includes("plank")), accepted);
      assert.deepEqual(demandFindings(compiler, bridge, demand),
        accepted ? [] : ["planks", "ports.top", "sites.top"]);
      assert.deepEqual(demandFindings(compiler, bridge, { ports: { missingLatch: {} } }),
        accepted ? ["ports.missingLatch"] : ["planks", "ports.missingLatch"]);
      const model = compiler.model.compile(AutoMovieArchetypeDrawbridge.create({ ...params, detail: "high" }));
      assert.ok(model.value);
      assert.deepEqual(model.success ? [] : model.errors.map(({ segments, value }) =>
        [segments.at(-1), value]), accepted ? [] : [["planks", planks]]);
      const names = model.value.model.affordances.map(({ id }) => id);
      assert.equal(names.includes("top"), accepted);
      assert.ok(names.includes("leaf") && names.includes("toe"));
      assert.equal(model.value.model.parts.filter(({ id }) => id.startsWith("plank-")).length,
        accepted ? 8 : 0);
    }
  } finally {
    compiler.close();
  }
});

test("withdraws the panel and grip copies and lift together while retaining the tracks and passage", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const contacts = { panel0: {}, panel3: {}, grip0: {}, passage: {} };
    const demand = { ports: contacts, sites: contacts, controls: { lift: { unit: "m" } } } as const;
    for (const panels of [4, 0, 1.5, -1, 0x1_0000_0000]) {
      const params = { width: 2.8, height: 2.4, thickness: 0.045, mass: 78, build: { panels } };
      const door = AutoMovieArchetypeSectionalDoor.part(params);
      const result = buildPart(compiler, door);
      const accepted = panels === 4;
      assert.deepEqual(result.told, accepted ? [] : [["panels", panels]]);
      assert.deepEqual(demandFindings(compiler, door, demand), accepted ? [] : [
        "controls.lift", "panels", "ports.grip0", "ports.panel0", "ports.panel3",
        "sites.grip0", "sites.panel0", "sites.panel3",
      ]);
      const model = compiler.model.compile(AutoMovieArchetypeSectionalDoor.create({ ...params, detail: "high" }));
      assert.ok(model.value);
      assert.deepEqual(model.success ? [] : model.errors.map(({ segments, value }) =>
        [segments.at(-1), value]), accepted ? [] : [["panels", panels]]);
      for (const side of ["left", "right"]) {
        assert.ok(result.parts.some((name) => name.includes(`track-${side}`)));
        assert.ok(model.value.model.parts.some(({ id }) => id.includes(`track-${side}`)));
      }
      for (const names of [result.sites, model.value.model.affordances.map(({ id }) => id)]) {
        assert.ok(names.includes("passage"));
        assert.deepEqual(names.filter((name) => /^(panel|grip)\d+$/.test(name)).sort(),
          accepted ? ["grip0", "panel0", "panel1", "panel2", "panel3"] : []);
      }
    }
  } finally {
    compiler.close();
  }
});

/** The middle bay stands once. The outer bays use independent copies of the same panel train. */
function loadingBays(sides: IAutoMoviePartUse, occupied: boolean): IAutoMoviePartAssembly {
  const centre = AutoMovieArchetypeSectionalDoor.part({ width: 2.8, height: 2.4, thickness: 0.045, mass: 78 });
  const contacts = {
    middle: AutoMovieArchetypePart.ref("centre", "panel0"),
    ...(occupied && {
      west: AutoMovieArchetypePart.ref("sides", "panel0", "west"),
      east: AutoMovieArchetypePart.ref("sides", "panel0", "east"),
    }),
  };
  return AutoMovieArchetypePart.assemble({
    base: "centre",
    uses: { centre: AutoMovieArchetypePart.use(centre), sides },
    joins: {},
    ports: { ...contacts, base: AutoMovieArchetypePart.ref("centre", "base"), entrance: AutoMovieArchetypePart.ref("centre", "passage") },
    sites: contacts,
    controls: {
      middleLift: AutoMovieArchetypePart.ref("centre", "lift"),
      ...(occupied && {
        westLift: AutoMovieArchetypePart.ref("sides", "lift", "west"),
        eastLift: AutoMovieArchetypePart.ref("sides", "lift", "east"),
      }),
    },
  });
}

const sideDoors = AutoMovieArchetypePart.use(AutoMovieArchetypeSectionalDoor.part({
  width: 2.8, height: { dimension: "clearHeight" }, thickness: 0.045, mass: 78,
  build: { panels: 4 },
}), {
  draw: { family: "loadingBay", units: { clearHeight: "m" } },
  values: { clearHeight: 2.4 },
});

const west: IAutoMoviePartCopy = { key: "west", frame: { xyz: [-4, 0, 0], xyzw: [0, 0, 0, 1] } };
const east: IAutoMoviePartCopy = {
  key: "east", frame: { xyz: [4, 0, 0], xyzw: [0, 1, 0, 0] }, values: { clearHeight: 3.2 },
};
const line = {
  shape: { type: "line", along: "x", align: "center" },
  count: 2, spacing: 8, keys: ["west", "east"],
} as const;

test("keeps the keyed door, its opening height and its lift together after reordering", () => {
  for (const sides of [AutoMovieArchetypePart.repeat(sideDoors, [west, east]), AutoMovieArchetypePart.repeat(sideDoors, [east, west]),
    { ...sideDoors, course: line }]) {
    const onLine = sides.course !== undefined;
    readPart(loadingBays(sides, true), (bays) => {
      assert.deepEqual(bays.sites(), ["east", "middle", "west"]);
      assertNear(bays.weigh().mass, 234, "three independent door assemblies");
      // The first face is halfway up one of four equal panels, flush with the opening.
      bays.stands("middle", [0, 0.3, 0], [0, 0, 1]);
      bays.stands("west", [-4, 0.3, 0], [0, 0, 1]);
      bays.stands("east", [4, onLine ? 0.3 : 0.4, 0], [0, 0, onLine ? 1 : -1]);
      const state = { westLift: 0.45, eastLift: 0.85 };
      bays.shifts("middle", state, [0, 0, 0]);
      bays.shifts("west", state, [0, 0.45, 0]);
      bays.shifts("east", state, [0, 0.85, 0]);
      bays.shifts("entrance", { middleLift: 1 }, [0, 0, 0]);
      bays.refuses({ westLift: 2.27 }, { eastLift: onLine ? 2.27 : 3.07 });
      if (!onLine) {
        const raised = bays.port("east", { eastLift: 2.32 });
        assertTriple(raised.at, [4, 2.72, 0], "only the taller door can lift this far on the straight");
      }
    });
  }
});

test("retains one unkeyed door when the side row is empty", () => {
  for (const sides of [AutoMovieArchetypePart.repeat(sideDoors, []), {
    ...sideDoors, course: { shape: line.shape, spacing: 8, count: 0, least: 0 },
  }]) {
    readPart(loadingBays(sides, false), (bays) => {
      assert.deepEqual(bays.sites(), ["middle"]);
      assertNear(bays.weigh().mass, 78, "only the centre door remains");
      bays.omits("westLift", "eastLift");
      bays.shifts("middle", { middleLift: 0.8 }, [0, 0.8, 0]);
    });
  }
});

test("withdraws course exports and diagnoses retained references to an empty explicit copy list", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const full = loadingBays(AutoMovieArchetypePart.repeat(sideDoors, [west, east]), true);
    const demand = {
      ports: { middle: {}, west: {}, east: {} },
      sites: { middle: {}, west: {}, east: {} },
      controls: { middleLift: { unit: "m" }, westLift: { unit: "m" }, eastLift: { unit: "m" } },
    } as const;
    assert.deepEqual(demandFindings(compiler, full, demand), []);
    const noCourse = loadingBays({
      ...sideDoors, course: { shape: line.shape, spacing: 8, count: 0, least: 0 },
    }, true);
    assert.deepEqual(demandFindings(compiler, noCourse, demand), [
      "controls.eastLift", "controls.westLift", "ports.east", "ports.west", "sites.east", "sites.west",
    ]);
    readPart(noCourse, (bays) => {
      assert.deepEqual(bays.sites(), ["middle"]);
      bays.omits("eastLift", "westLift");
      bays.shifts("middle", { middleLift: 0.4 }, [0, 0.4, 0]);
    });
    const empty = loadingBays(AutoMovieArchetypePart.repeat(sideDoors, []), true);
    const result = compiler.model.compile(AutoMovieArchetypePart.model("empty", AutoMovieArchetypePart.use(empty)));
    assert.ok(!result.success && result.value);
    const retained = result.value.model.affordances.map(({ id }) => id);
    assert.ok(retained.includes("middle") && !retained.includes("west") && !retained.includes("east"));
    for (const key of ["west", "east"]) {
      for (const [group, name] of [["ports", key], ["sites", key], ["controls", key + "Lift"]]) {
        assert.ok(result.errors.some((error) =>
          error.domain === "compiler" && error.kind === "reference" && error.value === key &&
          error.segments.slice(-3).join(".") === [group, name, "key"].join(".")),
        JSON.stringify(result.errors));
      }
    }
  } finally {
    compiler.close();
  }
});

test("locates a conflicting door course and a broken key at the caller's port", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const sides = AutoMovieArchetypePart.repeat(sideDoors, [west, east]);
    const sound = loadingBays(sides, true);
    const broken = {
      ...sound,
      ports: { ...sound.ports, east: AutoMovieArchetypePart.ref("sides", "panel0", "north") },
    };
    for (const [part, kind, path, stated] of [
      [loadingBays({ ...sides, course: line }, true), "conflict", "uses.sides.course", "sides"],
      [broken, "reference", "ports.east.key", "north"],
    ] as const) {
      const result = compiler.model.compile(AutoMovieArchetypePart.model("bays", AutoMovieArchetypePart.use(part)));
      assert.ok(!result.success);
      assert.ok(result.errors.some((error) => error.domain === "compiler" && error.kind === kind &&
        error.segments.slice(-3).join(".") === path && error.value === stated),
      JSON.stringify(result.errors));
    }
    const repaired = buildPart(compiler, sound);
    assert.deepEqual(repaired.told, []);
    assert.deepEqual(repaired.sites, ["east", "middle", "west"]);
  } finally {
    compiler.close();
  }
});
