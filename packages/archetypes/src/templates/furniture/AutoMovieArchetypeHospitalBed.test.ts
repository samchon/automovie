import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";

const LITTER = 0.5525;
const WAY = 0.1845;
const TOP = LITTER + 0.15;

test("lifts a hospital bed with everything that its litter carries", (): void =>
  readPart(AutoMovieArchetypeHospitalBed.part(), (bed) => {
    assert.ok(Math.abs(bed.weigh().mass - 200) <= 1e-9);
    assert.deepEqual(bed.sites(), [
      "backrest",
      "leftRailGrip",
      "leftSide",
      "rightRailGrip",
      "rightSide",
      "top",
    ]);
    bed.stands("top", [0, TOP, 0], [0, 1, 0]);
    bed.stands("leftSide", [0.455, TOP, 0]);
    bed.stands("leftRailGrip", [0.4815, TOP + 0.1935, 0], [1, 0, 0]);
    bed.stands("rightRailGrip", [-0.4815, TOP + 0.1935, 0], [-1, 0, 0]);
    for (const lift of [-WAY, WAY])
      for (const port of ["top", "leftSide", "leftRailGrip", "backrest"])
        bed.shifts(port, { lift }, [0, lift, 0]);
    assert.ok(Math.abs(bed.follows("liftStage", "lift", WAY) - 0.5 * WAY) <= 1e-9);
    bed.refuses({ lift: 0.185 }, { lift: -0.185 });
  }));

test("sits a patient up by the head section of a hospital bed alone", (): void =>
  readPart(AutoMovieArchetypeHospitalBed.part(), (bed) => {
    const half = 0.426;
    bed.stands("backrest", [0, TOP, 0.213 - 2 * half + half - 0.426], [0, 1, 0]);
    bed.shifts("backrest", { backrestTurn: 60 }, [0, half * (Math.sqrt(3) / 2), 0.5 * half]);
    bed.shifts("top", { backrestTurn: 60 }, [0, 0, 0]);
    bed.refuses({ backrestTurn: 60.1 }, { backrestTurn: -0.1 });
  }));

test("drops either rail of a hospital bed level with its mattress", (): void =>
  readPart(AutoMovieArchetypeHospitalBed.part(), (bed) => {
    for (const [side, other] of [
      ["left", "right"],
      ["right", "left"],
    ] as const) {
      const state = { [`${side}RailRelease`]: 1, [`${side}RailDrop`]: 0.22 };
      bed.shifts(`${side}RailGrip`, state, [0, -0.22, 0]);
      bed.shifts(`${other}RailGrip`, state, [0, 0, 0]);
      bed.refuses({ ...state, [`${side}RailDrop`]: 0.221 });
    }
    bed.locks({ brake: 1 }, { brake: 1, caster1Roll: 10 });
  }));

test("holds a raised rail of a hospital bed until its release lets go", () =>
  assertPartPlay.catchAtRest(AutoMovieArchetypeHospitalBed.part(), "leftRailDrop", 0.15, "leftRailRelease"));

test("refuses a hospital bed whose rails have no thickness", (): void =>
  refusePart(AutoMovieArchetypeHospitalBed.part({ overallWidth: 0.91 }), /positive/));

test("forwards mattress squeeze yield to both hospital bed mattress sections", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.01,
    readings: [{ load: 40, depth: 0.025 }],
    greatest: 0.025,
    source: "Mattress indentation test fixture.",
  };
  const bed = AutoMovieArchetypeHospitalBed.part({ squeeze });
  for (const key of ["lift-mattress", "backrestTurn-mattress"] as const) {
    const leaf = bed.uses[key]!.part;
    assert.ok(leaf.type === "leaf");
    assert.deepEqual(leaf.yields, squeeze);
  }
});
