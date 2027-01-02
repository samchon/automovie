import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLeverMachine } from "./AutoMovieArchetypeLeverMachine";

test("The rear guide rods and cable carry a split stack behind the back pad", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeLeverMachine.part({
      tube: 0.08, seat: { height: 0.5, width: 0.44, depth: 0.54, thickness: 0.06 },
      back: { length: 0.6, thickness: 0.07, lean: 30 },
      holds: { spacing: 0.62, height: 0.65, length: 0.18, diameter: 0.036 },
      end: { type: "roller", diameter: 0.13 },
      stack: {
        mass: 96, selected: 24, width: 0.36, depth: 0.18, height: 0.96, rise: 0.38,
        behind: 1.1, top: 1.9, rod: 0.026, rodSpacing: 0.2, cable: 0.008,
      },
      liftedPlates: 3, restingPlates: 9,
      colors: { frame: "#125368", stack: "#235391", metal: "#345414", pads: "#455437" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    for (const [member, color] of [
      ["holdBar", "#125368"],
      ["seatPost", "#125368"],
      ["stackLifted", "#235391"],
      ["stackResting", "#235391"],
      ["rod-left", "#345414"],
      ["rod-right", "#345414"],
      ["frame/seat:", "#455437"],
      ["backPad", "#455437"],
      ["lever/roller", "#455437"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    for (const [stack, expected] of [
      ["stackLifted", 24], ["stackResting", 72],
    ] as const) {
      const mass = Object.entries(product.masses!)
        .filter(([id]) => id.includes(stack))
        .reduce((total, [, kg]) => total + kg, 0);
      assertNear(mass, expected, stack + " mass");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("frame/seat:").y.size, 0.06, "seat cushion thickness");
      assertNear(piece("stackLifted").x.size, 0.36, "stackLifted x size");
      assertNear(piece("stackLifted").z.size, 0.18, "stackLifted z size");
      assertNear(piece("stackLifted").y.size, 0.24, "stackLifted y size");
      assertNear(piece("stackResting").y.size, 0.72, "stackResting y size");
      assertNear(piece("rod-left").x.size, 0.026, "rod-left x size");
      assertNear(piece("rod-left").y.size, 1.74, "rod-left y size");
      assertNear(piece("rod-left").x.high, 0.113, "rod-left x high");
      assertNear(piece("rod-right").x.low, -0.113, "rod-right x low");
      assertNear(piece("holdBar").x.size, 0.62, "holdBar x size");
      assertNear(piece("holdPost-left").y.high, 0.65, "holdPost-left y high");
      const pad = piece("backPad");
      assertNear(pad.x.size, 0.44, "backPad x size");
      // A 600 mm back at 30 degrees projects 300 mm on Z before its padding.
      assertNear(pad.z.size, 0.3 + 0.07 * Math.cos(Math.PI / 6), "padded back depth");
    });
    const roller = product.sites!.find(({ id }) => id === "roller");
    assert.ok(roller?.surface?.type === "line");
    assert.equal(roller.surface.points.length, 2);
    assertNear(roller.surface.points[1]!.x - roller.surface.points[0]!.x, 0.44, "roller length");
    assertNear(roller.surface.radius, 0.065, "roller radius");
    assert.deepEqual(roller.holds, { turnX: { type: "open" } });
    const leftSeatGrip = product.sites!.find(({ id }) => id === "leftSeatGrip");
    assert.ok(leftSeatGrip?.surface?.type === "line");
    assert.equal(leftSeatGrip.surface.points.length, 2);
    assertNear(leftSeatGrip.surface.points[1]!.x - leftSeatGrip.surface.points[0]!.x, 0.18, "leftSeatGrip length");
    assertNear(leftSeatGrip.surface.radius, 0.018, "leftSeatGrip radius");
    assert.deepEqual(leftSeatGrip.holds, { turnX: { type: "open" } });
    const rightSeatGrip = product.sites!.find(({ id }) => id === "rightSeatGrip");
    assert.ok(rightSeatGrip?.surface?.type === "line");
    assert.equal(rightSeatGrip.surface.points.length, 2);
    assertNear(rightSeatGrip.surface.points[1]!.x - rightSeatGrip.surface.points[0]!.x, 0.18, "rightSeatGrip length");
    assertNear(rightSeatGrip.surface.radius, 0.018, "rightSeatGrip radius");
    assert.deepEqual(rightSeatGrip.holds, { turnX: { type: "open" } });
    const backRest = product.sites!.find(({ id }) => id === "backRest")?.surface;
    assert.ok(backRest?.type === "patch");
    assert.equal(backRest.outline.length, 4);
    for (const { x, z } of backRest.outline) {
      assertNear(Math.abs(x), 0.22, "backRest half width");
      assertNear(Math.abs(z), 0.3, "backRest half depth");
    }
    readPart(part, (reader) => {
      reader.stands("backRest", [0, 0.7598076211, -0.69], [0, 0.5, 0.8660254038]);
      reader.stands("leftSeatGrip", [0.31, 0.65, -0.27]);
      reader.stands("rightSeatGrip", [-0.31, 0.65, -0.27]);
    });
    assert.equal(product.lines!.length, 1);
    const compiled = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model("lever-check", AutoMovieArchetypePart.use(part))),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(compiled, { tables: ["span"], sites: [] }),
    );
    try {
      for (const [name, start, end] of [
        ["cableStack", [0, 1.04, -1.1], [0, 1.86, -1.1]],
      ] as const) {
        const cable = product.lines!.find(({ id }) => id.includes(name));
        assert.ok(cable && cable.from.type === "part" && cable.to.type === "part");
        assert.equal(cable.radius, 0.004);
        const { span } = requireArchetypeFixture(
          reader.read({ type: "span", line: cable.id, state: {} }),
        );
        assertTriple([span.from.x, span.from.y, span.from.z], start, name + " start");
        assertTriple([span.to.x, span.to.y, span.to.z], end, name + " end");
      }
    } finally {
      reader.close();
    }
    readPartPieces(part, (_, points) => {
      // Each sheet has four bevel levels. The gaps keep adjacent sheets distinct.
      for (const [name, count] of [["stackLifted", 3], ["stackResting", 9]] as const) {
        const levels = new Set(points(name).map(([, y]) => y.toFixed(6)));
        assert.equal(levels.size, 4 * count, name);
      }
    }, "high");
  } finally {
    compiler.close();
  }
});
