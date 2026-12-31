import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeWindow } from "./AutoMovieArchetypeWindow";

test("keeps grip, aperture and sillEdge identical across low and high detail on all three sashes", () => {
  for (const kind of ["casement", "hung", "sliding"] as const) {
    const params = {
      kind,
      width: 1.2,
      height: 1.4,
      mass: 25,
      ...(kind === "casement" ? { swing: 80 } : { travel: 0.45 }),
      colors: { frame: "#915442", glass: "#88aaff", handle: "#333344" },
    };
    const stop = kind === "casement" ? 80 : 0.45;
    assertPartDetail(AutoMovieArchetypeWindow.part(params), {
      label: kind,
      ports: ["grip", "aperture", "sillEdge"],
      state: { sash: stop },
    });
  }
});

test("places the frame, sash and grip of a casement and swings grip about the right jamb", () => {
  const params = {
    kind: "casement",
    width: 1.2,
    height: 1.4,
    sillHeight: 0.7,
    handleHeight: 1.1,
    swing: 90,
    mass: 40,
    build: {
      frame: 0.05,
      wall: 0.2,
      depth: 0.06,
      handle: {
        radius: 0.01,
        length: 0.14,
        inset: 0.08,
        rise: 0.1,
        stand: 0.04,
        mount: 0.01,
      },
    },
    colors: { frame: "#583522", glass: "#759abc", handle: "#726245" },
  } as const;
  const fixture = openPartFixture({ casement: AutoMovieArchetypeWindow.part(params) });
  try {
    assertNear(fixture.weigh("casement").mass, 40, "window mass");
    assertTriple(fixture.port("casement", "grip").at, [-0.52, 1.1, 0.07], "grip");
    for (const angle of [30, 60, 90]) {
      const radians = (angle * Math.PI) / 180;
      const grip = fixture.port("casement", "grip", { sash: angle });
      assertTriple(
        grip.at,
        [
          0.6 - 1.12 * Math.cos(radians) - 0.07 * Math.sin(radians),
          1.1,
          0.07 * Math.cos(radians) - 1.12 * Math.sin(radians),
        ],
        "grip rotates with the sash",
      );
      assertTriple(fixture.port("casement", "sillEdge", { sash: angle }).at, [0, 0.7, 0.1], "fixed sill");
    }
    const { min, max } = fixture.extent("casement");
    assertNear(max.x - min.x, 1.3, "frame width");
    assertNear(max.y, 2.15, "frame head");
    const counts = tallyPartColors(fixture, "casement");
    assert.equal(counts["#759abc"], 1);
    assert.equal(counts["#726245"], 3);
    assert.ok(counts["#583522"]! >= 7);
  } finally {
    fixture.close();
  }
});

test("slides hung and sliding sashes linearly without moving the sillEdge", () => {
  for (const kind of ["hung", "sliding"] as const) {
    const params = {
      kind,
      width: 1.2,
      height: 1.4,
      travel: 0.45,
      mass: 18,
      build: { rail: 0.06, pane: 0.005, depth: 0.04, frame: 0.08 },
    };
    readPart(AutoMovieArchetypeWindow.part(params), (window) => {
      const shift = kind === "hung" ? ([0, 0.45, 0] as const) : ([-0.45, 0, 0] as const);
      window.shifts("grip", { sash: 0.45 }, shift);
      window.shifts("sillEdge", { sash: 0.45 }, [0, 0, 0]);
      window.refuses({ sash: 0.451 }, { sash: -0.001 });
    });
  }
});

test("attaches shards fracture outcome when fractureEnergy is provided and refuses invalid ranges", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeWindow.part({ kind: "casement", fractureEnergy: 50 });
    const declaration = AutoMovieArchetypePart.model("win", AutoMovieArchetypePart.use(part));
    const compiled = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(compiled.model.contact?.fracture, 50);
    assert.equal(compiled.model.fractures.length, 1);

    const bad = AutoMovieArchetypeWindow.part({ kind: "casement", swing: 250 });
    const badResult = compiler.model.compile(
      AutoMovieArchetypePart.model("bad-win", AutoMovieArchetypePart.use(bad)),
    );
    assert.equal(badResult.success, false);
    assert.ok(badResult.errors.some((finding) => finding.segments.includes("swing")));
  } finally {
    compiler.close();
  }
  refusePart(AutoMovieArchetypeWindow.part({ kind: "casement", fractureEnergy: 0 }), /fracture/i);
});
