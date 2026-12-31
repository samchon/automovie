import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertBoundPart } from "../../../internal/test/archetypes/assertBoundPart";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { turnParent } from "../../../internal/test/part-changes/turnParent";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShuttlecock } from "../ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeDart } from "./AutoMovieArchetypeDart";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeRacket } from "./AutoMovieArchetypeRacket";
import { AutoMovieArchetypeRunnerSled } from "./AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeSkateboard } from "./AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "./AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "./AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "./AutoMovieArchetypeSurfboard";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-5,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares shuttlecock, dart and lacrosse crosse parts with exact contacts and masses", () => {
  readPart(AutoMovieArchetypeShuttlecock.part(), (cock) => {
    cock.stands("face", [0, 0, 0], [0, -1, 0]);
    cock.stands("grip", [0, 0.01325, 0], [0, -1, 0]);
    near(cock.weigh().mass, 0.00512, "shuttlecock mass");
    assert.deepEqual(cock.sites(), ["face", "grip"]);
  });

  readPart(AutoMovieArchetypeDart.part(), (dart) => {
    dart.stands("tail", [0, 0, 0], [0, -1, 0]);
    dart.stands("tip", [0, 0.1525, 0], [0, 1, 0]);
    near(dart.weigh().mass, 0.022, "dart mass");
    assert.deepEqual(dart.sites(), ["grip", "tail", "tip"]);
  });

  readPart(AutoMovieArchetypeLacrosseCrosse.part(), (crosse) => {
    near(crosse.weigh().mass, 0.28, "crosse mass");
    assert.ok(crosse.sites().includes("blade"));
    assert.ok(crosse.sites().includes("grip"));
    assert.ok(crosse.sites().includes("pocket"));
    assert.ok(crosse.sites().includes("scoop"));
    assert.ok(crosse.sites().includes("lace0"));
  });
});

test("locates the four laces on the rim and a ball on the sloping pocket strings", () => {
  const fixture = openPartFixture({
    crosse: AutoMovieArchetypeLacrosseCrosse.part({
      head: 0.24, width: 0.14, rim: 0.01, laces: 4,
      pocketDepth: 0.06, ballDiameter: 0.06, string: 0.002,
    }),
  });
  try {
    const at = (name: string) => fixture.port("crosse", name).at;
    near(at("lace0")[1], 0.24, "throat");
    near(at("lace1")[0], 0.08, "right");
    near(at("lace2")[1], 0.01, "scoop");
    near(at("lace3")[0], -0.08, "left");
    // An 80 mm reach and 60 mm drop give a 100 mm string in this cross-section.
    near(at("pocket")[2], 0.032 * 100 / 80 - 0.06, "seat");
  } finally {
    fixture.close();
  }
});

test("takes the lacrosse bag and its four lace frames around with the parent", () => {
  for (const meshFoot of [0.015, 0.022]) {
    const part = AutoMovieArchetypeLacrosseCrosse.part({
      head: 0.24, width: 0.14, rim: 0.01, laces: 4, meshFoot, pocketDepth: 0.06,
      mesh: { source: "test mesh", fabric: { bending: 0.002 } },
    });
    const raised = turnParent(part, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
    for (const detail of ["low", "high"] as const) {
      readPart(AutoMovieArchetypePart.use(raised, { detail }), (stick) => {
        stick.stands("lace0", [1, 2, 3.24]);
        stick.stands("lace1", [1, 2.08, 3.125]);
        stick.stands("lace2", [1, 2, 3.01]);
        stick.stands("lace3", [1, 1.92, 3.125]);
      });
      readPartPieces(part, (_, points) => {
        const bottom = points("bag").filter(([, , z]) => Math.abs(z + 0.06) < 1e-6);
        near(Math.max(...bottom.map(([x]) => x)), meshFoot, "bag foot", 1e-6);
      }, detail);
    }
  }
});

test("hangs one measured lacrosse pocket by every stated lace", () => {
  const mesh = { source: "test mesh", fabric: { bending: 0.002 } };
  const compiler = new AutoMovieCompiler();
  try {
    for (const laces of [4, 12]) {
      const part = AutoMovieArchetypeLacrosseCrosse.part({ laces, mesh, meshFoot: 0.015, massKg: 0.31 });
      const crosse = readPartProducts(compiler, part);
      assert.deepEqual(crosse.errors, []);
      // A hollow loft has several collision cells. Each one belongs to the same tied sheet.
      const cells = Object.keys(crosse.solids!).filter((id) => id.includes("bag"));
      assert.ok(cells.length > 0);
      assert.deepEqual(Object.keys(crosse.yields!).sort(), cells.sort());
      for (const bag of Object.values(crosse.yields!)) {
        assert.equal(bag.type, "sheet");
        assert.equal(new Set(bag.held).size, laces);
        assert.deepEqual(bag.fabric, mesh.fabric);
        assert.equal(bag.source, mesh.source);
        assert.equal(bag.along, "z");
      }
      near(crosse.weight!.mass, 0.31, "with the bag");
      assert.ok(crosse.ports![`lace${laces - 1}`] && !crosse.ports![`lace${laces}`]);
    }
    const tooFew = readPartProducts(compiler, AutoMovieArchetypeLacrosseCrosse.part({ laces: 2, mesh }));
    assert.ok(tooFew.errors.some(({ value }) => value === 2));
    const bare = readPartProducts(compiler, AutoMovieArchetypeLacrosseCrosse.part({ laces: 0 }));
    assert.deepEqual(bare.errors, []);
    assert.deepEqual(bare.yields, {});
    assert.ok(!bare.ports?.lace0);
  } finally {
    compiler.close();
  }
});

test("declares all five racket kinds across strung, blade and core builds", () => {
  const fixture = openPartFixture({
    tennis: AutoMovieArchetypeRacket.part({ kind: "tennis" }),
    badminton: AutoMovieArchetypeRacket.part({ kind: "badminton" }),
    squash: AutoMovieArchetypeRacket.part({ kind: "squash" }),
    tableTennis: AutoMovieArchetypeRacket.part({ kind: "tableTennis" }),
    padel: AutoMovieArchetypeRacket.part({ kind: "padel" }),
  });
  try {
    assert.ok(fixture.sites("tennis").includes("throat"));
    assert.ok(!fixture.sites("badminton").includes("throat"));
    for (const id of ["tennis", "badminton", "squash", "tableTennis", "padel"] as const) {
      for (const site of ["grip", "face", "sweetSpot"]) {
        assert.ok(fixture.sites(id).includes(site), `${id} missing ${site}`);
      }
      assert.ok(fixture.weigh(id).mass > 0, `${id} mass`);
    }
  } finally {
    fixture.close();
  }
});

test("runs the left grip of a split throat from the neck to the shoulder", () => {
  // The head's middle is 0.55 m up, and the oval leaves for the handle 30 or 60 degrees
  // from straight down, at 0.12 and 0.15 m across and along.
  for (const [shoulderAngle, across, below] of [
    [30, 0.12 * 0.5, 0.15 * Math.sqrt(0.75)], [60, 0.12 * Math.sqrt(0.75), 0.15 * 0.5],
  ] as const) {
    const part = AutoMovieArchetypeRacket.part({
      length: 0.7, headWidth: 0.24, headLength: 0.3, handleLength: 0.2, neckRadius: 0.009, shoulderAngle,
    });
    const run = Math.hypot(across - 0.009, 0.55 - below - 0.2);
    const compiler = new AutoMovieCompiler();
    try {
      const product = readPartProducts(compiler, part);
      assert.deepEqual(product.errors, []);
      const arm = product.sites!.find(({ id }) => id === "throat")?.surface;
      assert.ok(arm?.type === "line");
      assert.equal(arm.points.length, 2);
      near(arm.points[1]!.x - arm.points[0]!.x, run, "length of the angled grip");
    } finally {
      compiler.close();
    }
    readPart(part, (racket) => {
      const { at, along, out } = racket.port("throat");
      const what: string = `${shoulderAngle} degrees`;
      near(at[0], -(0.009 + across) / 2, `${what} across`);
      near(at[1], (0.2 + 0.55 - below) / 2, `${what} up`);
      near(out[2], -1, `${what} out`);
      near(at[0] + along[0] * run / 2, -across, `${what} shoulder`);
      near(at[1] + along[1] * run / 2, 0.55 - below, `${what} shoulder height`);
      near(at[0] - along[0] * run / 2, -0.009, `${what} neck edge`);
      near(at[1] - along[1] * run / 2, 0.2, `${what} neck`);
      near(racket.port("sweetSpot").at[1], 0.55, what);
    });
  }
});

test("sets the grip and string bed of a racket from its stated measures", () => {
  for (const grip of [{ gripDiameter: 0.032 }, { gripCircumference: 0.032 * Math.PI }]) {
    const part = AutoMovieArchetypeRacket.part({
      ...grip, kind: "tennis", throat: "shaft", handleLength: 0.17,
      headWidth: 0.26, headLength: 0.32, length: 0.68, thickness: 0.018,
      rimWidth: 0.01, stringGauge: 0.0015, mains: 15, crosses: 19, massKg: 0.31,
      colors: { handle: "#901231", frame: "#b24122", strings: "#c27135", throat: "#598372" },
    });
    const compiler = new AutoMovieCompiler();
    try {
      const product = readPartProducts(compiler, part);
      assert.deepEqual(product.errors, []);
      const handle = product.sites!.find(({ id }) => id === "grip")?.surface;
      assert.ok(handle?.type === "line");
      near(handle.radius, 0.016, "grip radius");
      near(handle.points[1]!.x - handle.points[0]!.x, 0.17, "handle");
      near(product.weight!.mass, 0.31, "whole mass");
      assert.ok(Object.keys(product.solids!).some((name) => name.includes("strings")));
      assert.ok(!Object.keys(product.solids!).some((name) => name.includes("twine")));
      assert.deepEqual(new Set(Object.values(product.looks!).map(({ color }) => color)),
        new Set(["#901231", "#b24122", "#c27135", "#598372"]));
    } finally {
      compiler.close();
    }
    readPartPieces(part, (extent) => {
      const bed = extent("strings");
      near(bed.x.size, 0.24, "inside width");
      near(bed.y.size, 0.3, "inside length");
      near(bed.z.size, 0.003, "two string gauges");
    });
    readPart(part, (racket) => {
      racket.stands("face", [0, 0.52, 0.0015], [0, 0, 1]);
      racket.stands("grip", [0, 0.085, 0], [0, 0, -1]);
    });
  }
});

test.each([
  ["holeRings", 1.5], ["holeRings", -1], ["mains", 2.5], ["crosses", 0],
] as const)("reports an invalid racket count %s of %s at its input", (name, value) => {
  const compiler = new AutoMovieCompiler();
  try {
    const racket = AutoMovieArchetypeRacket.create(name === "holeRings" ? {
      kind: "padel", thickness: 0.038, handleLength: 0.15, headWidth: 0.215,
      headLength: 0.265, gripDiameter: 0.032, holeRings: value,
    } : {
      kind: "tennis", thickness: 0.024, handleLength: 0.185, neckRadius: 0.009,
      rimWidth: 0.011, [name]: value,
    }, 7);
    const result = compiler.model.compile(racket);
    assert.ok(!result.success, name);
    assert.ok(result.errors.some((error) => error.path.includes(name) && error.value === value),
      JSON.stringify(result.errors));
  } finally {
    compiler.close();
  }
});

test("keeps counts from a different racket build out of the draw", () => {
  const core = { kind: "padel", thickness: 0.038, handleLength: 0.15, headWidth: 0.215,
    headLength: 0.265, gripDiameter: 0.032 } as const;
  const strung = { kind: "tennis", thickness: 0.024, handleLength: 0.185, neckRadius: 0.009,
    rimWidth: 0.011 } as const;
  assert.deepEqual(AutoMovieArchetypeRacket.create({ ...core, mains: 14, crosses: 17 }, 7), AutoMovieArchetypeRacket.create(core, 7));
  assert.deepEqual(AutoMovieArchetypeRacket.create({ ...strung, holeRings: 2 }, 7), AutoMovieArchetypeRacket.create(strung, 7));
});

test.each([1.5, -1])("refuses %s hole rings on a padel part", (holeRings) =>
  refusePart(AutoMovieArchetypeRacket.part({ kind: "padel", holeRings }), /holeRings/));

test.each([0, 2])("preserves the complete padel drilling pattern for %i rings", (holeRings) => {
  const sizes = {
    kind: "padel", thickness: 0.038, handleLength: 0.15, headWidth: 0.215,
    headLength: 0.265, gripDiameter: 0.032, holePitch: 0.025, holeDiameter: 0.01, holeRings,
  } as const;
  const inspect = (points: readonly (readonly [number, number])[]) => {
    const middle = Math.max(...points.map(([, y]) => y)) - 0.1325;
    // The centre row has five holes. The rows outwards have three and one on each side.
    const rows = holeRings === 0 ? [[], [], [0], [], []] : [
      [0], [-25, 0, 25], [-50, -25, 0, 25, 50], [-25, 0, 25], [0],
    ];
    for (const [row, centres] of rows.entries()) {
      const height = middle + 0.025 * (row - 2);
      const actual = points.filter(([x, y]) => Math.abs(x) < 0.08 && Math.abs(y - height) < 1e-6);
      assert.deepEqual(
        new Set(actual.map(([x]) => Math.round(1000 * x))),
        new Set(centres.flatMap((x) => [x - 5, x + 5])),
      );
    }
  };
  const { reader } = prepareArchetype(AutoMovieArchetypeRacket.create(sizes, 7), { tables: ["mesh"] });
  const { positions } = requireArchetypeFixture(
    reader.read({ type: "mesh", part: "head", state: {} }),
  ).mesh;
  inspect(Array.from({ length: positions.length / 3 }, (_, i) =>
    [positions[3 * i]!, positions[3 * i + 1]!] as const));
  readPartPieces(AutoMovieArchetypeRacket.part(sizes), (_, points) =>
    inspect(points("head").map(([x, y]) => [x, y] as const)));
});

test("drills each requested ring into a coloured padel core at the stated pitch", () => {
  const sizes = {
    kind: "padel", holePitch: 0.025, holeDiameter: 0.01, massKg: 0.34,
    colors: { core: "#087c45" },
  } as const;
  const two = AutoMovieArchetypeRacket.part({ ...sizes, holeRings: 2 });
  const fixture = openPartFixture({ two });
  try {
    near(fixture.weigh("two").mass, 0.34, "whole racket");
    assert.equal(tallyPartColors(fixture, "two")["#087c45"], 1);
  } finally {
    fixture.close();
  }
  for (const [part, rings] of [[AutoMovieArchetypeRacket.part({ ...sizes, holeRings: 0 }), 0], [two, 2]] as const)
    readPartPieces(part, (extent, points) => {
      const y = extent("head").y;
      const row = points("head")
        .filter(([x, h]) => Math.abs(h - (y.low + y.high) / 2) < 1e-6 && Math.abs(x) < 0.08)
        .map(([x]) => Math.round(x * 1000));
      const edges = new Set<number>();
      for (let k = -rings; k <= rings; ++k) {
        edges.add(25 * k - 5);
        edges.add(25 * k + 5);
      }
      assert.deepEqual(new Set(row), edges);
    });
});

test("checks active string counts only on a strung racket", () => {
  refusePart(AutoMovieArchetypeRacket.part({ mains: 2.5 }), /mains/);
  refusePart(AutoMovieArchetypeRacket.part({ crosses: 0 }), /crosses/);
  assert.deepEqual(AutoMovieArchetypeRacket.part({ kind: "padel", mains: 0, crosses: 1.5 }), AutoMovieArchetypeRacket.part({ kind: "padel" }));
});

test("strings a racket with the stated mains and crosses in separate layers", () => {
  for (const [mains, crosses] of [[5, 7], [7, 5]] as const) {
    const sizes = {
      kind: "tennis", length: 0.68, mains, crosses, stringGauge: 0.002,
      headWidth: 0.26, headLength: 0.32, rimWidth: 0.01,
    } as const;
    readPartPieces(AutoMovieArchetypeRacket.part(sizes), (_, points) => {
      const wires = points("twine");
      assert.ok(wires.length > 0, "the drawn string bed");
      // Each wire has two edges, 1 mm either side of its centre. The frame supplies
      // the two outer edges of the opening, so five mains divide the width into six.
      for (const [axis, count, span, centre, side] of [
        [0, mains, 240, 0, -1], [1, crosses, 300, 520, 1],
      ] as const) {
        const edges = wires.filter((p) => p[2] * side > 0.001)
          .map((p) => Math.round(10 * (p[axis] * 1000 - centre)));
        const expected = new Set<number>();
        for (let i = 1; i <= count; ++i) {
          const wire = span * (i / (count + 1) - 0.5);
          for (const offset of [-1, 1]) expected.add(Math.round((wire + offset) * 10));
        }
        assert.deepEqual(new Set(edges), expected);
      }
    });
  }
});

test("builds each racket head to its stated sizes", () => {
  const sizes = { length: 0.5, headWidth: 0.2, headLength: 0.24, handleLength: 0.14, thickness: 0.018 };
  for (const build of ["strung", "core"] as const)
    readPartPieces(AutoMovieArchetypeRacket.part({ ...sizes, build, throat: "shaft" }), (extent) => {
      const { x, y, z } = extent("head");
      near(x.size, 0.2, `${build} width`, 2e-3);
      near(y.high, 0.5, `${build} top`, 2e-3);
      near(y.low, 0.26, `${build} foot`, 2e-3);
      near(z.size, 0.018, `${build} thickness`);
    });
  readPartPieces(AutoMovieArchetypeRacket.part({ kind: "tableTennis", ...sizes, rubberThickness: 0.004 }), (extent) => {
    near(extent("head").z.size, 0.01, "wood between the rubbers");
    near(extent("frontRubber").z.low, 0.005, "front rubber on the wood");
    near(extent("frontRubber").z.high, 0.009, "front face");
    near(extent("backRubber").z.high, -0.005, "back rubber on the wood");
  });
});

test("measures the cork and each independently widened feather at a fixed skirt mass", () => {
  const sizes = {
    massKg: 0.005, skirtMassKg: 0.002, corkDiameter: 0.026, corkHeight: 0.027,
    rootWidth: 0.002, vaneTipWidth: 0.01, vaneThickness: 0.0006,
    colors: { cork: "#865824", quill: "#d1bb84", vane: "#eeeeee" },
  };
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeShuttlecock.part(sizes);
    const product = readPartProducts(compiler, part);
    const bound = readPartProducts(compiler, AutoMovieArchetypePart.use(AutoMovieArchetypeShuttlecock.part({
      ...sizes, skirtMassKg: { dimension: "skirt" },
    }), {
      draw: { family: "plume", units: { skirt: "kg" }, fixed: { skirt: sizes.skirtMassKg } },
    }));
    assert.deepEqual(bound.errors, []);
    assert.deepEqual(bound.masses, product.masses);
    assert.deepEqual(product.errors, []);
    const pieces = Object.entries(product.masses!);
    near(pieces.find(([id]) => id.includes("cork"))![1], 0.003, "cork mass", 1e-9);
    for (const name of ["quill", "vane"]) {
      const stock = pieces.filter(([id]) => id.includes(name));
      assert.equal(stock.length, 16);
      for (const [, kg] of stock) near(kg, 0.0000625, name, 1e-9);
    }
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of Object.values(sizes.colors)) assert.ok(colors.has(color), color);
    for (const [name, color] of Object.entries(sizes.colors)) {
      const painted = Object.entries(product.looks!).filter(([id]) => id.includes(name));
      assert.ok(painted.length > 0, name);
      for (const [id, look] of painted) assert.equal(look.color, color, id);
    }
  } finally {
    compiler.close();
  }
  // At the plume on +Z the width lies on X. Each change widens just one dimension.
  for (const [rootWidth, vaneTipWidth] of [[0.002, 0.01], [0.003, 0.01], [0.002, 0.014]] as const) {
    readPartPieces(AutoMovieArchetypeShuttlecock.part({ ...sizes, rootWidth, vaneTipWidth }), (_, points) => {
      const vane = points("vane").filter(([x, , z]) => z > 0 && Math.abs(x) < 0.005);
      const edge = (rootWidth + vaneTipWidth) / 4;
      for (const x of [-edge, edge])
        assert.ok(vane.some(([u]) => Math.abs(u - x) < 1e-6), `vane edge at ${x}`);
    });
  }
});

test("shares a shuttlecock's weight between its cork and its skirt", () => {
  const fixture = openPartFixture(Object.fromEntries([1, 2, 3].map((grams) => [
    `skirt${grams}`, AutoMovieArchetypeShuttlecock.part({ massKg: 0.005, skirtMassKg: grams / 1000 }),
  ])));
  try {
    const [light, even, heavy] = [1, 2, 3].map((grams) => fixture.weigh(`skirt${grams}`));
    for (const { mass } of [light!, even!, heavy!]) near(mass, 0.005, "whole", 1e-9);
    const step: number = even!.centre[1] - light!.centre[1];
    assert.ok(step > 0.001, `a heavier skirt raises the balance by ${step} m`);
    near(heavy!.centre[1] - even!.centre[1], step, "in proportion", 1e-9);
  } finally {
    fixture.close();
  }
});

test("refuses a shuttlecock whose feathers cannot reach its skirt", () =>
  refusePart(AutoMovieArchetypeShuttlecock.part({ featherLength: 0.02, skirtDiameter: 0.08 }), /asin/));

test("keeps each selected skateboard deck and axle spacing under the chosen finish", () => {
  for (const [model, width, wheelbase] of [
    ["7.75x31.75", 7.75, 14], ["8.5x33.5", 8.5, 15],
  ] as const) {
    const board = AutoMovieArchetypeSkateboard.part({
      model, massKg: 3.4, colors: { deck: "#356814", trucks: "#823715", wheels: "#273489" },
    });
    const fixture = openPartFixture({ board });
    try {
      near(fixture.weigh("board").mass, 3.4, model);
      near(fixture.port("board", "frontStance").at[2], -wheelbase * 0.0127, "front");
      near(fixture.port("board", "rearStance").at[2], wheelbase * 0.0127, "rear");
      assert.deepEqual(tallyPartColors(fixture, "board"), {
        "#356814": 3, "#823715": 2, "#273489": 4,
      });
    } finally {
      fixture.close();
    }
    for (const detail of ["low", "high"] as const)
      readPart(AutoMovieArchetypePart.use(board, { detail }), (built) => near(built.weigh().mass, 3.4, detail));
    readPartPieces(board, (extent) => near(extent("deck").x.size, width * 0.0254, model));
  }
});

test("pitches skateboard kicks of other lengths by another angle", () => {
  // A 5:12 rise projects 260 and 130 mm to 240 and 120 mm, leaving 540 mm flat.
  assertBoundPart("degrees", Math.atan(5 / 12) * 180 / Math.PI, (kick) => AutoMovieArchetypeSkateboard.part({
    length: 0.9, nose: 0.26, tail: 0.13, thickness: 0.01, wheel: 0.05, truck: 0.055, kick,
  }), {
    mass: 3,
    sites: {
      nose: { at: [0, 0.18 + 0.12 / 13, -0.51 + 0.05 / 13], out: [0, 12 / 13, 5 / 13] },
      tail: { at: [0, 0.13 + 0.12 / 13, 0.39 - 0.05 / 13], out: [0, 12 / 13, -5 / 13] },
    },
  });
});

test("sets unequal skateboard kicks on the ends of the same flat deck", () => {
  // A 3:4 rise projects 200 and 150 mm to 160 and 120 mm, leaving 520 mm flat.
  assertBoundPart("degrees", Math.atan(3 / 4) * 180 / Math.PI, (kick) => AutoMovieArchetypeSkateboard.part({
    length: 0.8, nose: 0.2, tail: 0.15, thickness: 0.01, wheel: 0.05, truck: 0.055, kick,
  }), {
    mass: 3,
    sites: {
      nose: { at: [0, 0.208, -0.414], out: [0, 0.8, 0.6] },
      tail: { at: [0, 0.178, 0.374], out: [0, 0.8, -0.6] },
    },
  });
});

test("declares skateboard, ski, snowboard, surfboard and runner sled with controls and variants", () => {
  const boards = openPartFixture({
    board: AutoMovieArchetypeSkateboard.part(),
    sled: AutoMovieArchetypeRunnerSled.part(),
  });
  try {
    near(boards.extent("board").min.y, 0, "skateboard stands on wheels", 1e-4);
    near(boards.extent("sled").min.y, 0, "runners on snow", 1e-4);
  } finally {
    boards.close();
  }

  readPart(AutoMovieArchetypeSkateboard.part(), (board) => {
    near(board.weigh().mass, 3, "skateboard mass");
    assert.ok(board.sites().includes("frontStance"));
    assert.ok(board.sites().includes("rearStance"));
    assert.ok(board.sites().includes("tailStance"));
    assert.ok(board.sites().includes("frontLeftWheelRest"));
    board.refuses({ frontLean: 46 }, { backLean: -46 });
  });

  readPart(AutoMovieArchetypeSki.part(), (ski) => {
    assert.ok(ski.weigh().mass > 1, "ski mass");
    assert.deepEqual(ski.sites(), ["leftEdge", "rest", "rightEdge", "stance"]);
    ski.refuses({ heelLift: 55 });
  });

  readPart(AutoMovieArchetypeSnowboard.part({ goofy: true }), (sb) => {
    near(sb.weigh().mass, 3, "snowboard mass");
    assert.deepEqual(sb.sites(), ["frontBinding", "leftEdge", "rearBinding", "rightEdge", "top"]);
    sb.refuses({ frontStrap: 150 });
  });

  readPart(
    AutoMovieArchetypeSurfboard.part({
      fins: "thruster",
      frontFoot: 0.36,
      rearFoot: 0.36,
      palmAhead: 0.3,
      palmSpacing: 0.3,
      proneBehind: 0.15,
    }),
    (surf) => {
      assert.ok(surf.weigh().mass > 3, "board + 3 fins");
      for (const site of [
        "top",
        "rail",
        "leftRail",
        "rightRail",
        "prone",
        "leftPush",
        "rightPush",
        "frontStance",
        "rearStance",
      ]) {
        assert.ok(surf.sites().includes(site), `missing ${site}`);
      }
    },
  );

  readPart(AutoMovieArchetypeRunnerSled.part(), (sled) => {
    assert.deepEqual(sled.sites(), ["leftFoot", "leftRail", "rightFoot", "rightRail", "top"]);
    const rest = sled.port("leftFoot").at;
    const turned = sled.port("leftFoot", { steering: 4 }).at;
    assert.ok(turned[2] < rest[2], "steering bar turns left foot");
    sled.refuses({ steering: 6 });
  });
});

test("keeps mass, places and size of glide and racquet parts in high detail", () =>
  assertHighDetailKeeps({
    shuttlecock: AutoMovieArchetypeShuttlecock.part(),
    dart: AutoMovieArchetypeDart.part(),
    lacrosseCrosse: AutoMovieArchetypeLacrosseCrosse.part(),
    tennis: AutoMovieArchetypeRacket.part({ kind: "tennis" }),
    tableTennis: AutoMovieArchetypeRacket.part({ kind: "tableTennis" }),
    padel: AutoMovieArchetypeRacket.part({ kind: "padel" }),
    skateboard: AutoMovieArchetypeSkateboard.part(),
    ski: AutoMovieArchetypeSki.part(),
    snowboard: AutoMovieArchetypeSnowboard.part(),
    surfboard: AutoMovieArchetypeSurfboard.part({ fins: "thruster" }),
    runnerSled: AutoMovieArchetypeRunnerSled.part(),
  }));
