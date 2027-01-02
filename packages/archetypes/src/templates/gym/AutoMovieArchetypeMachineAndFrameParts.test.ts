import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeExerciseBike } from "./AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeLegPress } from "./AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeLeverMachine } from "./AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "./AutoMovieArchetypeSled";
import { AutoMovieArchetypeTrampoline } from "./AutoMovieArchetypeTrampoline";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-4,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("sizes the rails, carriage, handholds and loads of a leg press independently", () => {
  const press = AutoMovieArchetypeLegPress.part({
    incline: 45, rail: 1.6, gauge: 0.6, tube: 0.06, carriage: 0.35,
    holds: { spacing: 0.64, height: 0.47, length: 0.18, diameter: 0.04 },
    discs: { load: 35, stack: 0.11, disc: 0.42 },
  });
  readPart(press, (built) => {
    near(built.weigh().mass, 220, "both disc stacks");
    built.stands("leftSeatGrip", [0.32, 0.47, -0.175]);
    built.stands("rightSeatGrip", [-0.32, 0.47, -0.175]);
    built.shifts("leftPegMount", { press: 0.3 }, [0, Math.SQRT1_2 * 0.3, Math.SQRT1_2 * 0.3]);
  });
  readPartPieces(press, (extent) => {
    for (const [name, x] of [["left", 0.3], ["right", -0.3]] as const) {
      const rail = extent(`rail-${name}`);
      near((rail.x.low + rail.x.high) / 2, x, "gauge");
      near(rail.y.size, (1.6 + 0.06) * Math.SQRT1_2, "inclined rail");
      near(extent(`hold-${name}`).z.size, 0.18, "hand length");
      near(extent(`hold-${name}`).x.size, 0.04, "hand diameter");
      near(extent(`discs-${name}`).y.size, 0.42, "disc diameter", 2e-3);
    }
    near(extent("runnerLeft").z.size, (0.35 - 0.005 + 0.06) * Math.SQRT1_2, "runner");
  });
});

test("follows the rowing handle through the chain outlet at intermediate travel", () => {
  const machine = AutoMovieArchetypeRowingMachine.part({
    length: 2, seatHeight: 0.42, seatThickness: 0.06, handleRise: 0.32,
    handleInset: 0.55, caseHeight: 0.45, caseDepth: 0.42, handleTravel: 0.8, chain: 0.008,
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, machine);
    assert.deepEqual(product.errors, []);
    const chain = product.lines!.find(({ id }) => id.includes("chain"));
    assert.ok(chain);
    near(chain.radius!, 0.004, "chain radius");
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("rower", AutoMovieArchetypePart.use(machine))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["span"], sites: [] }));
    for (const travel of [0, 0.4, 0.8]) {
      const { span } = requireArchetypeFixture(reader.read({
        type: "span", line: chain.id, state: { handleTravel: [travel] },
      }));
      assertTriple([span.from.x, span.from.y, span.from.z], [0, 0.68, 0.45 - travel], "moving handle");
      assertTriple([span.to.x, span.to.y, span.to.z], [0, 0.68, 0.58], "fixed outlet");
    }
  } finally {
    compiler.close();
  }
});

test("declares sled, rack, trampoline, exercise bike and rowing machine parts", () => {
  readPart(AutoMovieArchetypeSled.part({ model: "Echo Dog" }), (sled) => {
    assert.ok(sled.weigh().mass > 35, "Echo Dog sled mass");
    assert.deepEqual(sled.sites(), ["left", "right", "top"]);
  });

  readPart(
    AutoMovieArchetypeRack.part({ safety: { height: 0.7, reach: 0.5, thickness: 0.05 } }),
    (rack) => {
      near(rack.weigh().mass, 54, "rack mass");
      assert.deepEqual(rack.sites(), ["rest", "safety"]);
      const rest = rack.port("rest").at;
      const higher = rack.port("rest", { pin: 0.1 }).at;
      near(higher[1] - rest[1], 0.1, "rack pin slide raises rest");
    },
  );

  readPart(AutoMovieArchetypeTrampoline.part({ hemEdges: true }), (tramp) => {
    near(tramp.weigh().mass, 125, "trampoline mass");
    assert.deepEqual(tramp.sites(), [
      "backHemEdge",
      "frontHemEdge",
      "leftHemEdge",
      "rightHemEdge",
      "top",
    ]);
    const rest = tramp.port("top").at;
    const dipped = tramp.port("top", { dip: 0.3 }).at;
    near(rest[1] - dipped[1], 0.3, "trampoline dip lowers bed");
  });

  readPart(
    AutoMovieArchetypeExerciseBike.part({
      flywheel: AutoMovieArchetypeExerciseBike.REFERENCE.flywheel,
      saddleSlide: AutoMovieArchetypeExerciseBike.REFERENCE.saddleSlide,
      barSlide: AutoMovieArchetypeExerciseBike.REFERENCE.barSlide,
    }),
    (bike) => {
      near(bike.weigh().mass, 61, "exercise bike mass");
      assert.deepEqual(bike.sites(), [
        "leftGrip",
        "leftPedal",
        "rightGrip",
        "rightPedal",
        "seat",
      ]);
      const pedalRest = bike.port("leftPedal").at;
      const pedalHalf = bike.port("leftPedal", { crank: 180 }).at;
      near(pedalRest[1] - pedalHalf[1], 0.34, "crank moves pedal by 2*crank");
      const seatRest = bike.port("seat").at;
      const seatUp = bike.port("seat", { saddleRise: 0.1 }).at;
      near(seatUp[1] - seatRest[1], 0.1, "saddleRise raises seat");
    },
  );

  readPart(
    AutoMovieArchetypeRowingMachine.part({ legs: "tall", fan: AutoMovieArchetypeRowingMachine.REFERENCE.fan }),
    (erg) => {
      assert.ok(erg.weigh().mass > 30, "tall RowErg mass");
      assert.deepEqual(erg.sites(), [
        "handle",
        "leftFoot",
        "leftGrip",
        "rightFoot",
        "rightGrip",
        "seat",
      ]);
      const seat0 = erg.port("seat").at;
      const seat1 = erg.port("seat", { seatTravel: 0.5 }).at;
      near(seat0[2] - seat1[2], 0.5, "seat slides along -Z");
    },
  );
});

test("declares leg press, cable machine and lever machine parts with coupled stacks", () => {
  readPart(
    AutoMovieArchetypeLegPress.part({ discs: { load: 40, stack: 0.12, disc: 0.45 } }),
    (press) => {
      near(press.weigh().mass, 230, "leg press + 2*40 kg discs");
      assert.deepEqual(press.sites(), [
        "backRest",
        "leftFoot",
        "leftPegMount",
        "leftSeatGrip",
        "rightFoot",
        "rightPegMount",
        "rightSeatGrip",
        "seat",
      ]);
      const foot0 = press.port("leftFoot").at;
      const foot1 = press.port("leftFoot", { press: 0.4 }).at;
      assert.ok(foot1[1] > foot0[1] && foot1[2] > foot0[2], "sled slides up inclined rails");
    },
  );

  readPart(
    AutoMovieArchetypeCableMachine.part({
      seat: {
        height: 0.48,
        width: 0.35,
        depth: 0.4,
        thickness: 0.06,
        ahead: 0.65,
        knees: { rise: 0.22, ahead: 0.1, diameter: 0.1 },
      },
      hands: 0.6,
      hand: 0.12,
      handleLength: 1.0,
    }),
    (pulldown) => {
      near(pulldown.weigh().mass, 180, "cable machine mass");
      assert.deepEqual(pulldown.sites(), ["kneeRest", "leftGrip", "rightGrip", "seat"]);
      pulldown.refuses({ draw: 2.5 });
    },
  );

  readPart(AutoMovieArchetypeCableMachine.part({ spacing: 2.2 }), (crossover) => {
    near(crossover.weigh().mass, 320, "crossover mass");
    assert.deepEqual(crossover.sites(), ["leftGrip", "rightGrip"]);
  });

  readPart(
    AutoMovieArchetypeLeverMachine.part({
      back: AutoMovieArchetypeLeverMachine.REFERENCE.back,
      holds: AutoMovieArchetypeLeverMachine.REFERENCE.holds,
      lap: { rise: 0.22, behind: 0.15, diameter: 0.11 },
    }),
    (legExt) => {
      near(legExt.weigh().mass, 160, "lever machine mass");
      assert.deepEqual(legExt.sites(), [
        "backRest",
        "lapRest",
        "leftSeatGrip",
        "rightSeatGrip",
        "roller",
        "seat",
      ]);
      const r0 = legExt.port("roller").at;
      const r1 = legExt.port("roller", { lever: 60 }).at;
      assert.ok(r1[1] > r0[1], "raise lever lifts roller");
    },
  );
});

test("keeps mass, places and size of gym machine and frame parts in high detail", () =>
  assertHighDetailKeeps({
    sled: AutoMovieArchetypeSled.part(),
    rack: AutoMovieArchetypeRack.part({ safety: { height: 0.7, reach: 0.5, thickness: 0.05 } }),
    trampoline: AutoMovieArchetypeTrampoline.part(),
    exerciseBike: AutoMovieArchetypeExerciseBike.part({
      flywheel: AutoMovieArchetypeExerciseBike.REFERENCE.flywheel,
      saddleSlide: AutoMovieArchetypeExerciseBike.REFERENCE.saddleSlide,
      barSlide: AutoMovieArchetypeExerciseBike.REFERENCE.barSlide,
    }),
    rowingMachine: AutoMovieArchetypeRowingMachine.part({ fan: AutoMovieArchetypeRowingMachine.REFERENCE.fan }),
    legPress: AutoMovieArchetypeLegPress.part({ discs: { load: 40, stack: 0.12, disc: 0.45 } }),
    cableMachine: AutoMovieArchetypeCableMachine.part(),
    leverMachine: AutoMovieArchetypeLeverMachine.part({
      back: AutoMovieArchetypeLeverMachine.REFERENCE.back,
      holds: AutoMovieArchetypeLeverMachine.REFERENCE.holds,
    }),
  }));
