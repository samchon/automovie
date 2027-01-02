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
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";

test("The draw cable meets the yoke and the selector raises three of twelve plates", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCableMachine.part({
      height: 2.3, width: 0.84, depth: 0.88, tube: 0.08, stackMass: 100, selected: 25,
      stackWidth: 0.34, stackDepth: 0.16, stackHeight: 0.96, liftedPlates: 3, restingPlates: 9,
      low: 0.8, high: 2, reach: 0.24, pulley: 0.16, pulleyWidth: 0.04, rod: 0.024,
      rodSpacing: 0.18, pulleyArm: 0.03, carriageHeight: 0.18, carriageDepth: 0.05,
      cable: 0.008, hang: 0.35, yoke: 0.15, handleLength: 0.5, hands: 0.3, hand: 0.11,
      seat: {
        height: 0.5, width: 0.42, depth: 0.45, thickness: 0.06, ahead: 0.92,
        plates: {
          ahead: 0.4, rise: 0.24, width: 0.15, length: 0.3, thickness: 0.02, gap: 0.1, tilt: 30,
        },
      },
      colors: { frame: "#125368", stack: "#235391", metal: "#345414", handle: "#455437", pads: "#565460", footplates: "#675483" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    for (const [member, color] of [
      ["postFront", "#125368"],
      ["footFront", "#125368"],
      ["stackLifted", "#235391"],
      ["stackResting", "#235391"],
      ["rodLeft", "#345414"],
      ["pulleyArm", "#345414"],
      ["carriageBody/carriage", "#345414"],
      ["yokeMin", "#455437"],
      ["yokeMax", "#455437"],
      ["pulleyBody/pulley", "#455437"],
      ["frame/seat:", "#565460"],
      ["plate-leftFoot", "#675483"],
      ["plate-rightFoot", "#675483"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    for (const [stack, expected] of [
      ["stackLifted", 25], ["stackResting", 75],
    ] as const) {
      const mass = Object.entries(product.masses!)
        .filter(([id]) => id.includes(stack))
        .reduce((total, [, kg]) => total + kg, 0);
      assertNear(mass, expected, stack + " mass");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("frame/seat:").y.size, 0.06, "seat cushion thickness");
      assertNear(piece("stackLifted").x.size, 0.34, "stackLifted x size");
      assertNear(piece("stackLifted").z.size, 0.16, "stackLifted z size");
      assertNear(piece("stackLifted").y.size, 0.24, "stackLifted y size");
      assertNear(piece("stackResting").y.size, 0.72, "stackResting y size");
      assertNear(piece("postFront").x.size, 0.08, "postFront x size");
      assertNear(piece("postRear").y.size, 2.14, "postRear y size");
      assertNear(piece("footFront").x.size, 0.84, "footFront x size");
      assertNear(piece("base").z.size, 0.88, "base z size");
      assertNear(piece("rodLeft").x.size, 0.024, "rodLeft x size");
      assertNear(piece("rodRight").x.low, -0.102, "rodRight x low");
      assertNear(piece("carriageBody/carriage").y.size, 0.18, "carriage y size");
      assertNear(piece("carriageBody/carriage").z.size, 0.05, "carriage z size");
      assertNear(piece("pulleyArm").x.size, 0.03, "pulleyArm x size");
      assertNear(piece("pulleyArm").z.size, 0.15, "pulleyArm z size");
      assertNear(piece("pulleyBody/pulley").x.size, 0.04, "pulleyBody x size");
      assertNear(piece("pulleyBody/pulley").y.size, 0.16, "pulleyBody y size");
      assertNear(piece("yokeMin").z.size, 0.008, "yokeMin z size");
    });
    readPartPieces(part, (piece) => {
      for (const [rope, x] of [["yokeMin", -0.125], ["yokeMax", 0.125]] as const) {
        const { x: across, y, z } = piece(rope);
        assertTriple([
          (across.low + across.high) / 2, (y.low + y.high) / 2, (z.low + z.high) / 2,
        ], [x, 0.525, -0.24], rope);
      }
    });
    readPart(part, (reader) => {
      assertTriple(reader.port("leftFoot").out, [0, 0.5, -0.8660254038], "tilted footplate");
    });
    const leftFoot = product.sites!.find(({ id }) => id === "leftFoot")?.surface;
    assert.ok(leftFoot?.type === "patch");
    assert.equal(leftFoot.outline.length, 4);
    for (const { x, z } of leftFoot.outline) {
      assertNear(Math.abs(x), 0.075, "leftFoot half width");
      assertNear(Math.abs(z), 0.15, "leftFoot half depth");
    }
    assert.equal(product.lines!.length, 2);
    const compiled = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model("cable-check", AutoMovieArchetypePart.use(part))),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(compiled, { tables: ["span"], sites: [] }),
    );
    try {
      for (const [name, start, end] of [
        ["cableDraw", [0, 0.8, -0.24], [0, 0.6, -0.24]],
        ["cableStack", [0, 1.04, 0.4], [0, 2.22, 0.4]],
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
