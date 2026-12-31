import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartYield,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeCord } from "./index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Triple = readonly [number, number, number];

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const MATTER = {
  material: "fabric",
  color: "#808080",
  roughness: 0.5,
  weight: { type: "measured" as const, kg: 0.2 },
} as const;

const CORD_YIELD: Extract<IAutoMoviePartYield, { readonly type: "cord" }> = {
  type: "cord",
  matter: {
    stretch: 5000,
    bend: 1e-4,
    twist: 1e-4,
    damping: 0.05,
    source: "test",
  },
};

function round(
  points: readonly (readonly [number, number, number])[] = [[0, 0, 0], [1, 0, 0]],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypeCord.round({
    matter: MATTER,
    points,
    radius: 0.01,
    yields: CORD_YIELD,
  });
}

function carrier(
  places: Readonly<Record<string, Triple>>,
): IAutoMoviePart {
  const ports: Record<string, IAutoMoviePartPort> = {};
  for (const [name, xyz] of Object.entries(places)) {
    ports[name] = {
      frame: { type: "turns", xyz, turns: [] },
      accepts: "both",
    };
  }
  return AutoMovieArchetypePart.frame(ports);
}

function joined(ends: readonly ("start" | "end")[]): IAutoMoviePart {
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  for (const end of ends)
    joins[end] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", end), AutoMovieArchetypePart.ref("cord", end));
  return AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: {
      rail: AutoMovieArchetypePart.use(carrier({ start: [0, 0, 0], end: [1, 0, 0] })),
      cord: AutoMovieArchetypePart.use(round()),
    },
    joins,
  });
}

function heldPositions(
  result: ReturnType<typeof readPartProducts>,
  held: readonly string[],
): readonly Triple[] {
  return held.map((id) => {
    const site = result.sites?.find((one) => one.id === id);
    assert.ok(site, `missing held site ${id}`);
    const { x, y, z } = site.frame.translation;
    return [x, y, z] as const;
  });
}

function sortedTriples(values: readonly Triple[]): readonly Triple[] {
  return [...values].sort((a, b) => a[0] - b[0]);
}

test("cord round holds the fixed ends it has, and lies loose without a join", () => {
  const loose = readPartProducts(compiler, round());
  assert.deepEqual(loose.errors, []);
  const looseYields = Object.values(loose.yields ?? {});
  assert.equal(looseYields.length, 1);
  assert.deepEqual(looseYields[0], { ...CORD_YIELD, held: [] });
  assert.deepEqual(Object.keys(loose.ports ?? {}).sort(), ["end", "start"]);
  assertTriple(loose.ports?.start.xyz ?? [0, 0, 0], [0, 0, 0], "cord start");
  assertTriple(loose.ports?.end.xyz ?? [0, 0, 0], [1, 0, 0], "cord end");

  const one = readPartProducts(compiler, joined(["start"]));
  assert.deepEqual(one.errors, []);
  const oneYield = Object.values(one.yields ?? {})[0];
  assert.ok(oneYield?.type === "cord");
  assert.equal(oneYield.held.length, 1);
  assert.deepEqual(sortedTriples(heldPositions(one, oneYield.held)), [[0, 0, 0]]);

  const both = readPartProducts(compiler, joined(["start", "end"]));
  assert.deepEqual(both.errors, []);
  const bothYield = Object.values(both.yields ?? {})[0];
  assert.ok(bothYield?.type === "cord");
  assert.equal(bothYield.held.length, 2);
  assert.deepEqual(sortedTriples(heldPositions(both, bothYield.held)), [
    [0, 0, 0],
    [1, 0, 0],
  ]);
});

test("cord flat keeps its width across and its thickness", () => {
  const flat = AutoMovieArchetypeCord.flat({
    matter: MATTER,
    points: [[0, 0, 0], [1, 0, 0]],
    width: 0.04,
    thickness: 0.004,
    across: [0, 0, 1],
    yields: CORD_YIELD,
  });
  const result = readPartProducts(compiler, flat);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds, "flat cord has bounds");
  assertTriple(
    [result.bounds.size.x, result.bounds.size.y, result.bounds.size.z],
    [1, 0.004, 0.04],
    "flat cord extents",
    1e-6,
  );
});

test("cord keeps anchors in its path and resolves ports for plain anchors", () => {
  const offset = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [[0, 0, 0], { part: null, offset: { x: 0.2, y: 0.1 } }],
    radius: 0.01,
    yields: CORD_YIELD,
  });
  const result = readPartProducts(compiler, offset);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(Object.keys(result.ports ?? {}).sort(), ["end", "start"]);
  assertTriple(result.ports?.start.xyz ?? [0, 0, 0], [0, 0, 0], "offset anchor cord start");
  assertTriple(result.ports?.end.xyz ?? [0, 0, 0], [0.2, 0.1, 0], "offset anchor cord end");

  const flat = AutoMovieArchetypeCord.flat({
    matter: MATTER,
    points: [{ part: null, offset: { x: 0.2, y: 0.1 } }, [0.4, 0.1, 0]],
    width: 0.04,
    thickness: 0.004,
    across: [0, 0, 1],
    yields: CORD_YIELD,
  });
  const flatResult = readPartProducts(compiler, flat);
  assert.deepEqual(flatResult.errors, []);
  assertTriple(flatResult.ports?.start.xyz ?? [0, 0, 0], [0.2, 0.1, 0], "flat offset anchor start");
  assertTriple(flatResult.ports?.end.xyz ?? [0, 0, 0], [0.4, 0.1, 0], "flat anchor end");

  const complex: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>[] = [
    { part: "post" },
    { part: null, align: { x: "max" }, offset: { x: 0.1 } },
    { part: null, cast: { from: { part: null, offset: { y: 1 } } } },
    { part: null, moves: [{ by: "lift", slide: { x: 1, y: 0, z: 0 } }] },
    { part: null, offset: { x: 0.1 }, reach: { x: 0.05 } },
    { part: null, offset: { x: 0.1 }, turn: { x: 0, y: 90, z: 0 } },
  ];
  for (const anchor of complex) {
    const leaf = AutoMovieArchetypeCord.round({
      matter: MATTER,
      points: [anchor, anchor],
      radius: 0.01,
      yields: CORD_YIELD,
    });
    assert.deepEqual(Object.keys(leaf.ports).sort(), [], JSON.stringify(anchor));
    assert.ok(leaf.element.shape.type === "path", JSON.stringify(anchor));
    assert.deepEqual(leaf.element.shape.points[0], anchor, JSON.stringify(anchor));
    assert.deepEqual(leaf.element.shape.points[1], anchor, JSON.stringify(anchor));
  }

  const mixed = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [{ part: "post" }, [1, 0, 0]],
    radius: 0.01,
    yields: CORD_YIELD,
  });
  assert.deepEqual(Object.keys(mixed.ports).sort(), ["end"]);
  assert.ok(mixed.element.shape.type === "path");
  assert.deepEqual(mixed.element.shape.points[0], { part: "post" });

  const inner = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [[0, 0, 0], { part: "post" }, [1, 0, 0]],
    radius: 0.01,
    yields: CORD_YIELD,
  });
  assert.deepEqual(Object.keys(inner.ports).sort(), ["end", "start"]);
  assert.ok(inner.element.shape.type === "path");
  assert.deepEqual(inner.element.shape.points[1], { part: "post" });
});

test("cord reports both independent faults in order and keeps the sound sibling", () => {
  const broken = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [[0, 0, 0], [0.4, 0, 0]],
    radius: 0.01,
    yields: {
      ...CORD_YIELD,
      matter: { ...CORD_YIELD.matter, stretch: -1 },
      deviation: -0.02,
    },
  });
  const sound = round([[0, 0, 0], [0.4, 0, 0]]);
  const rail = carrier({ broken: [0, 0, 0], sound: [0, 1, 0] });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: {
        rail: AutoMovieArchetypePart.use(rail),
        broken: AutoMovieArchetypePart.use(broken),
        sound: AutoMovieArchetypePart.use(sound),
      },
      joins: {
        broken: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "broken"), AutoMovieArchetypePart.ref("broken", "start")),
        sound: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "sound"), AutoMovieArchetypePart.ref("sound", "start")),
      },
    }),
  );
  const faults = result.errors.map(({ kind, path }) => ({
    kind,
    field: path.endsWith("yields.matter")
      ? "matter"
      : path.endsWith("yields.deviation")
        ? "deviation"
        : path,
  }));
  assert.deepEqual(faults, [
    { kind: "range", field: "matter" },
    { kind: "range", field: "deviation" },
  ]);
  assert.ok(
    Object.keys(result.masses ?? {}).some((id) => id.includes("sound")),
    "unaffected cord sibling is compiled",
  );
});

test("cord resolves symbolic points and follows mirrored and rotated uses", () => {
  const span: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "span" };
  const symbolic = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [[0, 0, 0], [span, 0, 0]],
    radius: 0.01,
    yields: CORD_YIELD,
  });
  const resolved = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(symbolic, {
      draw: AutoMovieArchetypeDraw.draw<"span">({
        family: "cord-symbolic",
        units: { span: "m" },
        fixed: { span: 1 },
      }),
    }),
  );
  assert.deepEqual(resolved.errors, []);
  assertTriple(resolved.ports?.end?.xyz ?? [0, 0, 0], [1, 0, 0], "symbolic cord end");

  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(carrier({ start: [0, 0, 0] })),
        cord: AutoMovieArchetypePart.use(round(), { mirror: "x" }),
      },
      joins: { cord: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "start"), AutoMovieArchetypePart.ref("cord", "start")) },
      ports: { end: AutoMovieArchetypePart.ref("cord", "end") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports?.end?.xyz ?? [0, 0, 0], [-1, 0, 0], "mirrored cord end");

  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
            accepts: "both",
          },
        })),
        cord: AutoMovieArchetypePart.use(round()),
      },
      joins: { cord: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("cord", "start")) },
      ports: { end: AutoMovieArchetypePart.ref("cord", "end") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assertTriple(rotated.ports?.end?.xyz ?? [0, 0, 0], [0, 1, 0], "rotated cord end");
});
