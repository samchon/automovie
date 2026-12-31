import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";

const { mass: adjMass, padMass: adjPadKg, ...adjRest } = GYM_INPUTS.adjustableBench;
const adjustable = {
  ...adjRest,
  massKg: adjMass,
  padKg: adjPadKg,
} as const satisfies AutoMovieArchetypeBench.IAdjustablePartParams;

describe("AutoMovieArchetypeBench", (): void => {
  test("builds flat and adjustable benches on the floor at their stated sizes and weights", (): void => {
    const step = {
      length: 0.9, width: 0.26, height: 0.35, massKg: 9, pad: 0.04, leg: 0.02, inset: 0.1, seat: 0.25,
    } as const;
    const parts = {
      flat: AutoMovieArchetypeBench.part(),
      step: AutoMovieArchetypeBench.part(step),
      adj: AutoMovieArchetypeBench.part(adjustable),
      roller: AutoMovieArchetypeBench.part({
        ...adjustable,
        roller: { length: 0.5, diameter: 0.1, height: 0.25, reach: 0.12 },
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      const stepExt = fixture.extent("step");
      assertNear(stepExt.min.y, 0, "step floor");
      assertNear(stepExt.max.y, step.height, "step height");
      assertNear(stepExt.max.x - stepExt.min.x, step.width, "step width");
      assertNear(stepExt.max.z - stepExt.min.z, step.length, "step length");
      assertNear(fixture.weigh("step").mass, step.massKg, "step mass");
      assertNear(fixture.port("step", "seat").at[1], step.height, "step seat y");

      const adjExt = fixture.extent("adj");
      assertNear(adjExt.min.y, 0, "adj floor");
      assertNear(adjExt.max.y, adjustable.height, "adj height");
      assertNear(fixture.weigh("adj").mass, adjustable.massKg, "adj mass");

      assert.ok(!fixture.sites("adj").includes("legRest"), "no roller when omitted");
      assert.ok(fixture.sites("roller").includes("legRest"), "roller site present");
      assertNear(fixture.port("roller", "legRest").at[1], 0.25, "roller height");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });

  test("turns the back about its axle and raises the seat independently", (): void => {
    const adj = AutoMovieArchetypeBench.part(adjustable);
    readPart(adj, (part) => {
      const restSeat = part.port("seat").at;
      const restTop = part.port("top").at;
      const drop = adjustable.pad + adjustable.axle / 2;
      const axle = { y: adjustable.height - drop, z: -(adjustable.gap / 2 + adjustable.backInset) };
      const arm = { y: drop, z: -(adjustable.back / 2 - adjustable.backInset) };
      for (const angle of [-adjustable.decline, 0, 30, 45, adjustable.incline]) {
        const turn = (angle * Math.PI) / 180;
        const surface = part.port("top", { backAngle: angle }).at;
        assertNear(surface[1], axle.y + arm.y * Math.cos(turn) - arm.z * Math.sin(turn), `${angle} y`);
        assertNear(surface[2], axle.z + arm.z * Math.cos(turn) + arm.y * Math.sin(turn), `${angle} z`);
        assert.deepEqual(part.port("seat", { backAngle: angle }).at, restSeat, "seat stays");
        const left = part.port("leftHeadGrip", { backAngle: angle }).at;
        const right = part.port("rightHeadGrip", { backAngle: angle }).at;
        assertNear(left[1], right[1], `${angle} head grips level`);
        assertNear(left[0] - right[0], adjustable.width / 2, `${angle} head grips apart`);
      }
      for (const angle of [8, 20, 30]) {
        assert.ok(part.port("seat", { seatAngle: angle }).at[1] > restSeat[1], `seat rises at ${angle}`);
        assert.deepEqual(part.port("top", { seatAngle: angle }).at, restTop, "back stays");
      }
    });
  });
});
