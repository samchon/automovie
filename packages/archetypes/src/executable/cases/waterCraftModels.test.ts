import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = 1e-9,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("hulls of one published size", (): void => {
  test("keep the Pungo 120's, the dinghy's and the double scull's figures for any seed", (): void => {
    for (const seed of [undefined, 1, 7]) {
      const kayak = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeKayak.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 32, column: 32 }, }, seed)),
      ).model;
      near(kayak.dimensions.length!, 3.66, "kayak length", 1e-12);
      near(kayak.dimensions.beam!, 0.74, "kayak beam", 1e-12);
      near(kayak.dimensions.cockpitWidth!, 0.56, "cockpit", 1e-12);
      assert.deepEqual(
        new Set(kayak.affordances.map(({ id }) => id)),
        new Set(["seat", "leftFoot", "rightFoot", "leftFootSlide", "rightFootSlide"]),
      );
      assert.deepEqual(kayak.affordances.find(({ id }) => id === "seat")!.footrests, {
        left: "leftFoot",
        right: "rightFoot",
      });
      const dinghy = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeDinghy.create(
            {
              location: {
                file: "src/executable/cases/waterCraftModels.test.ts",
                line: 43,
                column: 11,
              },
              ...WATERCRAFT_INPUTS.dinghy,
            },
            seed,
          ),
        ),
      ).model;
      assert.equal(dinghy.dimensions.length, 3.64);
      assert.equal(dinghy.dimensions.beam, 1.42);
      near(
        dinghy.affordances.find(({ id }) => id === "rudder")!.frame.translation.z,
        -1.82,
        "rudder",
        1e-12,
      );
      const scull = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeDoubleScull.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 53, column: 32 }, }, seed)),
      ).model;
      assert.equal(scull.dimensions.length, 9.4);
      assert.equal(scull.dimensions.oarLength, 2.9);
    }
  });
});

describe("a kayak paddle", (): void => {
  test("turns its tips away from the shaft and its thumbs toward the middle", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeKayakPaddle.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 80, column: 30 }, length: 2.4, gripSpacing: 0.54 }, 1)),
    );
    const paddle = publication.model;
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["direction"],
      sites: ["leftTip", "rightTip", "leftGrip", "rightGrip"],
    }));
    const axisX = (site: string, axis: "x" | "y"): number =>
      requireArchetypeFixture(reader.read({
        type: "direction", state: {}, from: { site, axis },
      })).unit.x;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const tip = paddle.affordances.find(({ id }) => id === `${side}Tip`)!;
      near(tip.frame.translation.x, sign * 1.2, `${side} tip`, 1e-12);
      near(axisX(tip.id, "y"), sign, `${side} out`);
      const grip = paddle.affordances.find(({ id }) => id === `${side}Grip`)!;
      near(
        axisX(grip.id, "x"),
        -sign,
        `${side} thumb`,
      );
    }
    for (const seed of [1, 2, 3]) {
      const length: number = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeKayakPaddle.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 107, column: 32 }, gripSpacing: 0.54 }, seed)),
      ).model.dimensions.length!;
      assert.ok(length >= 2.2 && length <= 2.6, `${length}`);
    }
  });
});

describe("a scenic ship", (): void => {
  test("seats four rowers a side only when oared", (): void => {
    for (const [kind, count] of [
      ["oared", 8],
      ["wheelhouse", 0],
    ] as const) {
      const ship = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeScenicShip.create(
            {
              location: {
                file: "src/executable/cases/waterCraftModels.test.ts",
                line: 112,
                column: 11,
              },
              ...WATERCRAFT_INPUTS.scenicShip[kind],
            },
            1,
          ),
        ),
      ).model;
      assert.equal(
        ship.affordances.filter(({ id }) => id.startsWith("rower-")).length,
        count,
        kind,
      );
    }
  });
});

describe("a wheelchair", (): void => {
  const chair = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 109, column: 28 }, kind: "selfPropelled", model: "ergo3-410-7" }, 1)),
  ).model;

  test("builds its read row whole, feet on the footplates and arms at the seat's sides", (): void => {
    near(chair.dimensions.seatWidth!, 0.41, "seat width");
    near(chair.dimensions.width!, 0.595, "width");
    near(chair.dimensions.mass!, 14, "mass");
    near(chair.affordances.find((site) => site.id === "seat")!.width!, 0.41, "seat site");
    assert.deepEqual(chair.affordances.find((site) => site.id === "seat")!.footrests, {
      left: "leftFootplate",
      right: "rightFootplate",
    });
    for (const [id, sign] of [
      ["leftArm", 1],
      ["rightArm", -1],
    ] as const) {
      const arm = chair.affordances.find((site) => site.id === id)!.frame.translation;
      near(arm.x, sign * 0.205, `${id} x`);
      near(arm.z, 0.435 / 2, `${id} z`);
    }
    near(chair.affordances.find((site) => site.id === "leftSpin")!.frame.translation.y, 12 * 0.0254, "axle");
  });

  test("gives a handrim only to a self-propelled chair", (): void => {
    assert.ok(chair.affordances.some(({ id }) => id === "leftRim"));
    const transport = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/waterCraftModels.test.ts", line: 135, column: 30 }, kind: "transport" }, 1)),
    ).model;
    assert.ok(transport.affordances.every(({ id }) => !id.endsWith("Rim")));
  });
});
