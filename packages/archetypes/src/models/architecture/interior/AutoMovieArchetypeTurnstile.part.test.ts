import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeTurnstile } from "./AutoMovieArchetypeTurnstile";

test("brings the next arm of a tripod level after a third of a turn", (): void =>
  readPart(AutoMovieArchetypeTurnstile.part({ kind: "tripod" }), (gate) => {
    assert.ok(Math.abs(gate.weigh().mass - 60) <= 1e-9);
    gate.stands("cardReader", [-0.385, 1.03, -0.265], [0, 1, 0]);
    gate.stands("passageCorridor", [0, 0, 0], [0, 1, 0]);
    // The middle of the level arm is 232.5 mm from the point where the arms meet.
    gate.stands("armBar", [0.0125, 0.85, 0], [0, 1, 0]);
    // Each of the other two arms goes a quarter across, three quarters down and the rest aside.
    const aside = 0.2325 * Math.sqrt(3 / 8);
    gate.shifts("armBar", { barrierArm: 120, release: 1 }, [-0.174375, -0.174375, aside]);
    gate.shifts("armBar", { barrierArm: 240, release: 1 }, [-0.174375, -0.174375, -aside]);
    gate.shifts("armBar", { barrierArm: 360, release: 1 }, [0, 0, 0]);
    gate.refuses({ barrierArm: 360.1, release: 1 }, { barrierArm: -0.1, release: 1 }, { release: 2 });
  }));

test("closes the far side of a tripod with a second cabinet where one is stated", (): void =>
  readPart(AutoMovieArchetypeTurnstile.part({ kind: "tripod", farCabinet: true }), (gate) =>
    gate.spans([-0.495, 0, -0.45], [0.495, 1.03, 0.45]),
  ));

test("opens both leaves of a flap gate away from the person who enters", (): void =>
  readPart(AutoMovieArchetypeTurnstile.part({ kind: "flap" }), (gate) => {
    gate.spans([-0.575, 0, -0.65], [0.575, 1.08, 0.65]);
    assert.ok(Math.abs(gate.weigh().mass - 120) <= 1e-9);
    // A leaf of 297 mm turns about a post 307 mm from the middle.
    gate.stands("leftLeafFace", [0.1585, 0.55, -0.006], [0, 0, -1]);
    gate.stands("rightLeafFace", [-0.1585, 0.55, -0.006], [0, 0, -1]);
    const open = { leftPaddleLeaf: 90, rightPaddleLeaf: 90, release: 1 };
    gate.shifts("leftLeafFace", open, [0.1425, 0, 0.1545]);
    gate.shifts("rightLeafFace", open, [-0.1425, 0, 0.1545]);
    gate.refuses({ ...open, leftPaddleLeaf: 90.1 }, { ...open, rightPaddleLeaf: -0.1 });
  }));

test("holds the arm of a tripod and the leaves of a flap gate until a card lets them go", () => {
  assertPartPlay.catchAtRest(AutoMovieArchetypeTurnstile.part({ kind: "tripod" }), "barrierArm", 120, "release");
  assertPartPlay.catchAtRest(AutoMovieArchetypeTurnstile.part({ kind: "flap" }), "leftPaddleLeaf", 45, "release");
});

test("honours custom turnstile sizes, mass, build.swing and drawing overrides", (): void => {
  const tripodCustom = AutoMovieArchetypeTurnstile.part({
    kind: "tripod",
    passageWidth: 0.6,
    cabinetWidth: 0.24,
    cabinetHeight: 1.05,
    armHeight: 0.9,
    armLength: 0.45,
    mass: 75,
    drawings: {
      "body-rightCabinet": { type: "bevel", width: 0.24, height: 0.85, depth: 0.9, inset: 0.005 },
    },
  });
  readPart(tripodCustom, (gate) => {
    assert.ok(Math.abs(gate.weigh().mass - 75) <= 1e-9);
    // headX = -0.3 + 0.055 = -0.245; armBar center = -0.245 + 0.5 * (0.45 + 0.045) = 0.0025.
    gate.stands("armBar", [0.0025, 0.9, 0], [0, 1, 0]);
  });
  assertPartDetail(tripodCustom, { ports: ["armBar", "cardReader"], label: "turnstile-tripod" });

  const flapCustom = AutoMovieArchetypeTurnstile.part({
    kind: "flap",
    mass: 135,
    build: { swing: 75 },
    passageWidth: 0.7,
    drawings: {
      "leftPaddleLeaf-pane": { type: "bevel", width: 0.322, height: 0.8, depth: 0.012, inset: 0.002 },
    },
  });
  readPart(flapCustom, (gate) => {
    assert.ok(Math.abs(gate.weigh().mass - 135) <= 1e-9);
    gate.refuses({ leftPaddleLeaf: 75.1, rightPaddleLeaf: 0, release: 1 });
  });
  assertPartDetail(flapCustom, { ports: ["leftLeafFace", "rightLeafFace"], label: "turnstile-flap" });
});

test("refuses a gate whose rounded ends are longer than its cabinet", (): void =>
  refusePart(AutoMovieArchetypeTurnstile.part({ kind: "tripod", endRadius: 0.5 }), /positive/));
