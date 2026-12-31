import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";

const SITES = [
  "frontLeftGrip",
  "frontRightGrip",
  "guardGrip",
  "ladderGrip",
  "leftSide",
  "rearLeftGrip",
  "rearRightGrip",
  "rightSide",
  "top",
  "upperTop",
];

test("stands two mattresses between the posts of a bunk bed", (): void =>
  readPart(AutoMovieArchetypeBunkBed.part(), (bed) => {
    bed.spans([-0.485, 0, -1.03], [0.485, 1.57, 1.03]);
    assert.ok(Math.abs(bed.weigh().mass - 55) <= 1e-9);
    assert.deepEqual(bed.sites(), [...SITES, "rung0", "rung1", "rung2", "rung3"].sort());
    bed.stands("top", [0, 0.35, 0], [0, 1, 0]);
    bed.stands("leftSide", [0.45, 0.35, 0]);
    bed.stands("rightSide", [-0.45, 0.35, 0]);
    // 0.91 m over the lower support.
    bed.stands("upperTop", [0, 1.26, 0], [0, 1, 0]);
    // 13 cm over a mattress of 19 cm, less half of the bar.
    bed.stands("guardGrip", [-0.46, 1.415, 0], [-1, 0, 0]);
    bed.stands("frontLeftGrip", [0.42, 0.185, 0.85], [0, -1, 0]);
    bed.stands("rearRightGrip", [-0.42, 0.185, -0.85], [0, -1, 0]);
    // The stile leaves 38 cm to the post at the foot, and the rungs bridge them.
    bed.stands("ladderGrip", [0.47, 0.7075, 0.625], [1, 0, 0]);
    bed.stands("rung0", [0.47, 1.11 / 8, 0.8025], [1, 0, 0]);
    bed.stands("rung3", [0.47, (7 * 1.11) / 8, 0.8025]);
  }));

test("keeps the names of the lower rungs when another is added", (): void =>
  readPart(AutoMovieArchetypeBunkBed.part({ rungs: 5, mass: 60 }), (bed) => {
    for (const rung of [0, 1, 2, 3, 4])
      bed.stands(`rung${rung}`, [0.47, (1.11 * (rung + 0.5)) / 5, 0.8025]);
    assert.ok(Math.abs(bed.weigh().mass - 60) <= 1e-9);
  }));

test("refuses a bunk bed too short for the gap at its ladder", (): void =>
  refusePart(AutoMovieArchetypeBunkBed.part({ overallLength: 0.3 }), /heights must increase/));

test("forwards mattress squeeze yield to both bunks", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.01,
    readings: [{ load: 40, depth: 0.02 }],
    greatest: 0.02,
    source: "Mattress indentation test fixture.",
  };
  const bed = AutoMovieArchetypeBunkBed.part({ squeeze });
  for (const key of ["body-mattressLower", "body-mattressUpper"] as const) {
    const leaf = bed.uses[key]!.part;
    assert.ok(leaf.type === "leaf");
    assert.deepEqual(leaf.yields, squeeze);
  }
});
