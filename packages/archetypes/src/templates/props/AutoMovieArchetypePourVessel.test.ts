import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

test.each([
  [{ kind: "cup", model: "smartStackable" }, 0.165, 0.055],
  [{ kind: "cup", model: "smartCoffee" }, 0.18, 0.055],
  [{ kind: "pitcher", model: "taizeCruche" }, 0.68, 0.17],
  [{ kind: "pitcher", model: "alcoa" }, 0.9, 0.21],
] as const)("stands the maker's %j at its size and mass", (params, kg, height) =>
  assertObjectPart(AutoMovieArchetypePourVessel.part(params), { kg, size: [undefined, height, undefined] }),
);

test("pours in front of the handle that lifts it", () =>
  readObjects({ jug: AutoMovieArchetypePourVessel.part() }, ({ site }) => {
    // The spout reaches 0.32 of the radius over the rim, and its edge is 6 mm thick.
    assertTriple(site("jug", "lip").at, [0, 0.17, 0.055 * 1.32 - 0.003], "spout");
    // The fingers have 3 cm behind the rim, and the bar is 12 mm thick.
    assertTriple(site("jug", "grip").at, [0, 0.085, -(0.055 + 0.036)], "handle");
  }));

test("turns the mouth and the spout with a tilted jug", () => {
  const compiler = new AutoMovieCompiler();
  const { ref, use } = AutoMovieArchetypePart;
  const turned = Math.PI / 6;
  try {
    // A stand holds the jug by its foot and leans it 60 degrees toward its spout.
    const stand = AutoMovieArchetypePart.frame({
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      held: {
        frame: { xyz: [0, 0.3, 0], xyzw: [Math.sin(turned), 0, 0, Math.cos(turned)] },
        accepts: "both",
      },
    });
    const root = AutoMovieArchetypePart.assemble({
      base: "stand",
      uses: { stand: use(stand), jug: use(portSites(AutoMovieArchetypePourVessel.part())) },
      joins: { foot: AutoMovieArchetypePart.fixed(ref("stand", "held"), ref("jug", "base")) },
      ports: { mouth: ref("jug", "site:mouth"), lip: ref("jug", "site:lip") },
    });
    requireArchetypeFixture(
      compiler.parts.replace([AutoMovieArchetypePart.model("tilted", use(root))]),
    );
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("tilted", { ports: ["mouth", "lip"], controls: [] }),
    );
    const { ports } = requireArchetypeFixture(reader.pose({}));
    const sine: number = Math.sin(Math.PI / 3);
    assertTriple(ports["mouth"]!.xyz, [0, 0.3 + 0.085, 0.17 * sine], "mouth");
    // Its lowest point is now the spout, over which the drink runs out.
    const reach: number = 0.055 * 1.32 - 0.003;
    assertTriple(
      ports["lip"]!.xyz,
      [0, 0.3 + 0.085 - reach * sine, 0.17 * sine + 0.5 * reach],
      "spout",
    );
    assert.ok(ports["lip"]!.xyz[1] < ports["mouth"]!.xyz[1]);
    reader.close();
  } finally {
    compiler.close();
  }
});

test("holds contents and pours a stream over the pitcher lip", () => {
  const part = AutoMovieArchetypePourVessel.part({
    kind: "pitcher",
    model: "taizeCruche",
    contents: {
      share: 0.46,
      color: "#6b3e26",
      density: 1000,
      stream: { flow: 0.0001, speed: 0.3, falls: 0.25 },
    },
  });
  assert.ok("filling" in (part.controls ?? {}), "exposes filling channel control");
  assert.ok("pouring" in (part.controls ?? {}), "exposes pouring channel control");
  assertObjectPart(part, { kg: 0.68, size: [undefined, 0.17, undefined] });
});

test("supports specimen build overrides, rejects conflicting makers and handle loop below table", () => {
  const jug = AutoMovieArchetypePourVessel.part({
    kind: "pitcher",
    sizes: "specimen",
    height: 0.3,
    diameter: 0.18,
    kg: 2.1,
    build: { base: 0.7, loop: 0.1, spout: { reach: 0.5, shoulder: 0.4 } },
  });
  assert.ok(jug.uses.drawn);
  readObjects({ jug }, ({ site, weigh }) => {
    assertTriple(site("jug", "lip").at, [0, 0.3, 0.135], "specimen spout");
    assert.ok(Math.abs(weigh("jug").mass - 2.1) <= 1e-9);
  });
  assert.throws(() =>
    readObjects(
      { conflict: AutoMovieArchetypePourVessel.part({ kind: "pitcher", height: 0.17, kg: 0.9 }) },
      ({ weigh }) => weigh("conflict"),
    ),
  );
  assert.throws(() =>
    readObjects(
      { low: AutoMovieArchetypePourVessel.part({ kind: "cup", sizes: "specimen", height: 0.04, diameter: 0.09, kg: 0.12 }) },
      ({ weigh }) => weigh("low"),
    ),
    /table/,
  );
});
