import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";

const INCH = 0.0254;
const LITTER = 0.6955;
const WAY = 0.864 - LITTER;
const SIDE = 13 * INCH;
const END = 42.5 * INCH;

test("raises and lowers the litter of a stretcher over its published range", (): void =>
  readPart(AutoMovieArchetypeGurney.part(), (gurney) => {
    assert.ok(Math.abs(gurney.weigh().mass - 100) <= 1e-9);
    assert.deepEqual(gurney.sites(), ["leftSide", "rightSide", "top"]);
    gurney.stands("top", [0, LITTER + 0.14, 0], [0, 1, 0]);
    gurney.stands("leftSide", [SIDE, LITTER + 0.14, 0]);
    gurney.shifts("top", { lift: WAY }, [0, WAY, 0]);
    gurney.shifts("leftSide", { lift: -WAY }, [0, -WAY, 0]);
    for (const lift of [-WAY, 0, WAY])
      assert.ok(Math.abs(gurney.follows("liftStage", "lift", lift) - 0.5 * lift) <= 1e-9);
    gurney.refuses({ lift: 0.17 }, { lift: -0.17 });
    gurney.rejectsDrive({ liftStage: 0.05 });
  }));

test("turns and rolls each caster of a stretcher until the brake holds it", (): void =>
  readPart(AutoMovieArchetypeGurney.part(), (gurney) => {
    const track = SIDE - 0.036;
    for (const [caster, x, z] of [
      [1, 1, 1],
      [2, -1, 1],
      [3, 1, -1],
      [4, -1, -1],
    ] as const) {
      const mark = `caster${caster}RollMark`;
      const axle = z * (END - 0.1);
      gurney.stands(mark, [x * track, 0.1, axle + 0.1]);
      gurney.shifts(mark, { [`caster${caster}Roll`]: 90 }, [0, -0.1, -0.1]);
      const reach = 0.1 + 0.03 * z;
      gurney.shifts(mark, { [`caster${caster}Swivel`]: 90 }, [reach, 0, -reach]);
      gurney.locks(
        { brake: 1 },
        { brake: 1, [`caster${caster}Roll`]: 10 },
        { brake: 1, [`caster${caster}Swivel`]: 10 },
      );
    }
    gurney.shifts("caster1RollMark", { lift: WAY }, [0, 0, 0]);
  }));

test("drops the siderails of a stretcher built with them", (): void =>
  readPart(AutoMovieArchetypeGurney.part({ build: { siderail: { rise: 0.2, thickness: 0.03 } } }), (gurney) => {
    assert.deepEqual(gurney.sites(), [
      "leftRailGrip",
      "leftSide",
      "rightRailGrip",
      "rightSide",
      "top",
    ]);
    gurney.stands("leftRailGrip", [SIDE + 0.015, LITTER + 0.325, 0], [1, 0, 0]);
    gurney.stands("rightRailGrip", [-SIDE - 0.015, LITTER + 0.325, 0], [-1, 0, 0]);
    gurney.shifts("leftRailGrip", { leftRailRelease: 1, leftRailDrop: 0.2 }, [0, -0.2, 0]);
    gurney.shifts("rightRailGrip", { leftRailRelease: 1, leftRailDrop: 0.2 }, [0, 0, 0]);
    gurney.shifts("rightRailGrip", { lift: WAY }, [0, WAY, 0]);
    gurney.refuses({ leftRailRelease: 1, leftRailDrop: 0.21 });
  }));

test("binds the litter of a stretcher to a length and refuses an angle", (): void => {
  const source = { type: "estimate", reason: "a ward of the test" } as const;
  const set = (unit: "m" | "degrees") =>
    AutoMovieArchetypePart.use(AutoMovieArchetypeGurney.part({ litter: { dimension: "bench" } }), {
      draw: {
        family: "ward",
        units: { bench: unit },
        bands: { bench: AutoMovieArchetypeDraw.value(unit, 0.6, source) },
      },
    });
  readPart(set("m"), (gurney) => {
    gurney.stands("top", [0, 0.74, 0]);
    gurney.shifts("top", { lift: 0.264 }, [0, 0.264, 0]);
    gurney.refuses({ lift: 0.265 }, { lift: -0.074 });
  });
  refusePart(set("degrees"), /degrees/);
});

test("refuses a stretcher whose columns have no length", (): void =>
  refusePart(AutoMovieArchetypeGurney.part({ build: { lowest: 0.09 } }), /heights must increase/));

test("forwards mattress squeeze yield to the stretcher mattress", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.01,
    readings: [{ load: 40, depth: 0.02 }],
    greatest: 0.02,
    source: "Mattress indentation test fixture.",
  };
  const leaf = AutoMovieArchetypeGurney.part({ squeeze }).uses["lift-mattress"]!.part;
  assert.ok(leaf.type === "leaf");
  assert.deepEqual(leaf.yields, squeeze);
});
