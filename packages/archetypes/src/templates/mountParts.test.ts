import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart as Part } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyBank as Bank } from "../models/music/AutoMovieArchetypeKeyBank";
import { AutoMovieArchetypeBundle as Bundle } from "./AutoMovieArchetypeBundle";
import { AutoMovieArchetypeFrame as Frame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHeldTool as Tool } from "./AutoMovieArchetypeHeldTool";
import { AutoMovieArchetypeKeyField as KeyField } from "./AutoMovieArchetypeKeyField";
import { AutoMovieArchetypeRotor as Rotor } from "./AutoMovieArchetypeRotor";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const port = { frame, accepts: "both" } as const;
const point = { frame, surface: { type: "point" } } as const;
const body = Part.frame({ first: port, second: port }, { grip: point, end: point });
const item = {
  part: Part.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "oak", weight: { type: "measured", kg: 1 },
    },
    ports: { foot: port, face: port },
  }),
  demand: { mount: "foot" },
};

function conflicts(part: IAutoMoviePartAssembly) {
  const compiler = new AutoMovieCompiler();
  try {
    return readPartProducts(compiler, part).errors
      .filter(({ kind }) => kind === "conflict")
      .map(({ path, value }) => [path.match(/variants\[\d+\]\.(\w+)/)?.[1], value]);
  } finally {
    compiler.close();
  }
}

test("a bundle cannot silently replace its base with the repeated unit", () => {
  const part = Bundle.part({ base: "unit", body, unit: item, places: { a: Part.ref("unit", "first") } });
  assert.deepEqual(conflicts(part), [["uses", "unit"]]);
  assert.deepEqual(part.uses.unit!.part, body);
});

test("a rotor keeps the hub when a blade has its name", () => {
  const part = Rotor.part({
    base: "stand", body, hub: { ...item, at: Part.ref("stand", "first") },
    members: { hub: { ...item, socket: "face" } },
  });
  assert.deepEqual(conflicts(part), [["uses", "hub"], ["joins", "hub"]]);
  assert.equal(part.joins.hub!.type, "hinge");
});

test("a copied member cannot overwrite a join or a forwarded port", () => {
  const part = Frame.part({ base: "root", body, members: {
    first: { ...item, at: Part.ref("root", "first"), joinName: "fit-a",
      publish: { ports: { "tip-a": "face" } } },
    next: { ...item, at: { copies: { a: Part.ref("root", "second") } }, joinName: "fit",
      publish: { ports: { tip: "face" } } },
  } });
  assert.deepEqual(conflicts(part), [["joins", "fit-a"], ["ports", "tip-a"]]);
  assert.equal(part.joins["fit-a"]!.to.use, "first");
  assert.deepEqual(part.ports!["tip-a"], Part.ref("first", "face"));
});

test("a working end cannot replace a grip at the same public site", () => {
  const grip = Part.ref("tool", "grip");
  const part = Tool.part({ base: "tool", handle: body, fittings: {},
    grips: { contact: grip }, ends: { contact: Part.ref("tool", "end") } });
  assert.deepEqual(conflicts(part), [["sites", "contact"]]);
  assert.deepEqual(part.sites!.contact, grip);
});

test("two pressed rows cannot publish the same key", () => {
  const key = Bank.key({ width: 0.02, height: 0.014, length: 0.1, stroke: 0.006, kg: 0.04 });
  const part = KeyField.part({ base: "bed", body, keys: {
    upper: { type: "pressed", part: key, copies: [{ key: "c", at: Part.ref("bed", "first") }] },
    lower: { type: "pressed", part: key, copies: [{ key: "c", at: Part.ref("bed", "second") }] },
  } });
  assert.deepEqual(conflicts(part), [["joins", "key:c"], ["controls", "c"], ["sites", "c"]]);
  assert.deepEqual(part.controls!.c, Part.ref("upper", "press", "c"));
  assert.deepEqual(part.sites!.c, Part.ref("upper", "face", "c"));
});
