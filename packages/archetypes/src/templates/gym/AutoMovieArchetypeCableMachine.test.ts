import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";

const { column, crossover, pulldown, row } = GYM_INPUTS.cableMachine;

function toPartParams<T extends { readonly mass: number }>(
  params: T,
): Omit<T, "mass"> & { readonly massKg: number } {
  const { mass, ...rest } = params;
  return { ...rest, massKg: mass };
}

describe("AutoMovieArchetypeCableMachine", (): void => {
  test("stands every machine of the family on the floor at its height and weight", (): void => {
    const parts = {
      column: AutoMovieArchetypeCableMachine.part(toPartParams(column)),
      crossover: AutoMovieArchetypeCableMachine.part(toPartParams(crossover)),
      pulldown: AutoMovieArchetypeCableMachine.part(toPartParams(pulldown)),
      row: AutoMovieArchetypeCableMachine.part(toPartParams(row)),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [
        ["column", column],
        ["crossover", crossover],
        ["pulldown", pulldown],
        ["row", row],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(ext.max.y, params.height, `${key} height`);
        assertNear(fixture.weigh(key).mass, params.mass, `${key} mass`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });

  test("takes the cable travel in metres from a draw", () => {
    const machine = AutoMovieArchetypeCableMachine.part({
      ...toPartParams(column), draw: { dimension: "stroke" }, ratio: 2,
    });
    readPart(AutoMovieArchetypePart.use(machine, {
      draw: { family: "cable", units: { stroke: "m" }, fixed: { stroke: 0.8 } },
    }), (part) => {
      assertNear(part.follows("stack", "draw", 0.8), 0.4, "lift at full extension");
      part.refuses({ draw: 0.801 });
    });
  });

  test("gears the stack by draw over ratio and moves the handle in every direction", (): void => {
    const col = AutoMovieArchetypeCableMachine.part(toPartParams(column));
    readPart(col, (part) => {
      assertNear(part.follows("stack", "draw", column.draw), column.draw / column.ratio, "full stack lift");
      assertNear(part.port("grip").at[1], column.low - column.hang, "hangs at rest");
      assertNear(part.port("grip").at[2], -column.reach, "ahead of column");
      assertNear(part.port("grip", { carriage: column.high - column.low }).at[1], column.high - column.hang, "carriage up");
      const pulled = part.port("grip", { carriage: 0.6, aim: 90, draw: 0.7 }).at;
      assertNear(pulled[1], column.low + 0.6, "level pull y");
      assertNear(pulled[2], -column.reach - column.hang - 0.7, "level pull z");
      const aside = part.port("grip", { swing: 90, aim: 90, draw: 0.7 }).at;
      assertNear(aside[1], column.low, "side pull y");
      assertNear(aside[0], -column.hang - 0.7, "side pull x");
      const lifted = part.port("grip", { aim: 180, draw: 0.7 }).at;
      assertNear(lifted[1], column.low + column.hang + 0.7, "curl up");
    });
  });

  test("gives a crossover two independent columns, pulldown a knee rest, and row two footplates", (): void => {
    const cross = AutoMovieArchetypeCableMachine.part(toPartParams(crossover));
    readPart(cross, (part) => {
      assertNear(part.port("leftGrip").at[0], crossover.spacing / 2, "left at +X");
      assertNear(part.port("rightGrip").at[0], -crossover.spacing / 2, "right at -X");
      assert.deepEqual(
        part.port("rightGrip", { leftDraw: 1, leftCarriage: 0.5 }).at,
        part.port("rightGrip").at,
      );
      assertNear(part.follows("leftStack", "leftDraw", 1), 1 / crossover.ratio, "left stack");
    });

    const pull = AutoMovieArchetypeCableMachine.part(toPartParams(pulldown));
    readPart(pull, (part) => {
      assertNear(part.port("seat").at[1], pulldown.seat.height, "seat height");
      assertNear(part.port("leftGrip").at[0] - part.port("rightGrip").at[0], pulldown.hands, "hands apart");
      assert.ok(part.port("kneeRest").at[2] > part.port("seat").at[2], "knee rest ahead of seat");
    });

    const rower = AutoMovieArchetypeCableMachine.part(toPartParams(row));
    readPart(rower, (part) => {
      const left = part.port("leftFoot").at;
      const right = part.port("rightFoot").at;
      assert.ok(left[0] > 0 && right[0] < 0);
      assertNear(left[0] - right[0], row.seat.plates.gap + row.seat.plates.width, "feet apart");
      assert.ok(left[2] > part.port("seat").at[2], "feet ahead of seat");
    });
  });
});
