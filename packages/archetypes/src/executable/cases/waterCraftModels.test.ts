import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { KAYAK_BANDS } from "../../internal/watercraft-geometry/KAYAK_BANDS";
import { DINGHY_BANDS } from "../../internal/watercraft-geometry/DINGHY_BANDS";
import { DOUBLE_SCULL_BANDS } from "../../internal/watercraft-geometry/DOUBLE_SCULL_BANDS";
import { KAYAK_PADDLE_BANDS } from "../../internal/watercraft-geometry/KAYAK_PADDLE_BANDS";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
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
        compiler.model.compile(AutoMovieArchetypeKayak.create({ }, seed)),
      ).model;
      near(kayak.dimensions.length!, KAYAK_BANDS.length!.value, "kayak length", 1e-12);
      near(kayak.dimensions.beam!, KAYAK_BANDS.beam!.value, "kayak beam", 1e-12);
      near(kayak.dimensions.cockpitWidth!, KAYAK_BANDS.cockpitWidth!.value, "cockpit", 1e-12);
      assert.deepEqual(
        new Set(kayak.affordances.map(({ id }) => id)),
        new Set(["seat", "leftFoot", "rightFoot", "leftFootSlide", "rightFootSlide"]),
      );
      const dinghy = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeDinghy.create(
            {
              ...WATERCRAFT_INPUTS.dinghy,
            },
            seed,
          ),
        ),
      ).model;
      assert.equal(dinghy.dimensions.length, DINGHY_BANDS.length!.value);
      assert.equal(dinghy.dimensions.beam, DINGHY_BANDS.beam!.value);
      near(
        dinghy.affordances.find(({ id }) => id === "rudder")!.frame.translation.z,
        -1.82,
        "rudder",
        1e-12,
      );
      const scull = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeDoubleScull.create({ }, seed)),
      ).model;
      assert.equal(scull.dimensions.length, DOUBLE_SCULL_BANDS.length.value);
      assert.equal(scull.dimensions.oarLength, 2.9);
    }
  });
});

describe("a kayak paddle", (): void => {
  test("turns its tips away from the shaft and its thumbs toward the middle", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeKayakPaddle.create({ length: 2.4, gripSpacing: 0.54 }, 1)),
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
        compiler.model.compile(AutoMovieArchetypeKayakPaddle.create({ gripSpacing: 0.54 }, seed)),
      ).model.dimensions.length!;
      assert.ok(length >= archetypeRange(KAYAK_PADDLE_BANDS.length!).minimum && length <= archetypeRange(KAYAK_PADDLE_BANDS.length!).maximum, `${length}`);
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

  test("honors custom build stand area and limp sail sheet yields", (): void => {
    const built = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScenicShip.create(
          {
            ...WATERCRAFT_INPUTS.scenicShip.wheelhouse,
            build: { stand: { width: 1.4, depth: 1.1 } },
          },
          1,
        ),
      ),
    ).model;
    const helm = built.affordances.find(({ id }) => id === "helm");
    assert.ok(helm);
    near(helm.width!, 1.4, "helm stand width");
    near(helm.depth!, 1.1, "helm stand depth");

    const limpSail = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScenicShip.create(
          {
            ...WATERCRAFT_INPUTS.scenicShip.squareSail,
            sheet: {
              fabric: { bending: 5e-5, warp: 9000, weft: 9000 },
              source: "Authored for this test.",
            },
          },
          1,
        ),
      ),
    );
    const yields = requireArchetypeFixture(
      compiler.model.product(limpSail, { type: "yields" }),
    );
    assert.ok(yields["sail-0-0"] && yields["sail-0-0"].type === "sheet");
  });
});

describe("a wheelchair", (): void => {
  const chair = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled", model: "ergo3-410-7" }, 1)),
  ).model;

  test("builds its read row whole, feet on the footplates and arms at the seat's sides", (): void => {
    near(chair.dimensions.seatWidth!, 0.41, "seat width");
    near(chair.dimensions.width!, 0.595, "width");
    near(chair.dimensions.mass!, 14, "mass");
    near(chair.affordances.find((site) => site.id === "seat")!.width!, 0.41, "seat site");
    for (const place of ["leftFootplate", "rightFootplate"])
      assert.ok(chair.affordances.some(({ id }) => id === place), place);
    for (const [id, sign] of [
      ["leftArm", 1],
      ["rightArm", -1],
    ] as const) {
      const arm = chair.affordances.find((site) => site.id === id)!.frame.translation;
      near(arm.x, sign * (0.41 / 2), `${id} x`);
      near(arm.z, 0.435 / 2, `${id} z`);
    }
    near(chair.affordances.find((site) => site.id === "leftSpin")!.frame.translation.y, 12 * AutoMovieArchetypeUnits.INCH, "axle");
  });

  test("gives a handrim only to a self-propelled chair", (): void => {
    assert.ok(chair.affordances.some(({ id }) => id === "leftRimGrip"));
    const transport = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeWheelchair.create({ kind: "transport" }, 1)),
    ).model;
    assert.ok(transport.affordances.every(({ id }) => !id.endsWith("RimGrip")));
  });

  test("holds each handrim on the stated number of rimStays", (): void => {
    for (const rimStays of [4, 8]) {
      const built = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeWheelchair.create(
            { kind: "selfPropelled", model: "ergo3-410-7", rimStays },
            1,
          ),
        ),
      ).model;
      assert.equal(
        built.parts.filter(({ id }) => id.startsWith("handrim-left-stay-")).length,
        rimStays,
      );
    }
  });
});
