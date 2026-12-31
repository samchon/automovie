import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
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
import { requireStatedFaults } from "./internal/requireStatedFaults";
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
  test("only a fitted jib takes its clew dimensions and swing", () => {
    const invalid = { jibClewAhead: -1, jibClewHeight: -2, jibSwing: -3 };
    const bare = { mass: 82, jib: "none" } as const;
    const clean = AutoMovieArchetypeDinghy.create(bare, 7);
    const omitted = AutoMovieArchetypeDinghy.create({ ...bare, ...invalid }, 7);
    assert.deepEqual(omitted, clean);
    const { model } = prepareArchetype(omitted);
    assert.ok(model.affordances.every(({ id }) => id !== "jib"));
    const fitted = AutoMovieArchetypeDinghy.create({ mass: 82, jib: "fitted", ...invalid }, 7);
    const faults = requireStatedFaults(compiler.model.compile(fitted));
    for (const [key, input] of Object.entries(invalid))
      assert.ok(faults.some(({ segments, value }) => segments.includes(key) && value === input), key);
  });

  test("elliptic chines keep the hulls' physical sections and rigging", () => {
    assertArchetypeDetail(AutoMovieArchetypeKayak.create({}),
      AutoMovieArchetypeKayak.create({ detail: "high" }));
    assertArchetypeDetail(AutoMovieArchetypeDoubleScull.create({}),
      AutoMovieArchetypeDoubleScull.create({ detail: "high" }));
    assertArchetypeDetail(AutoMovieArchetypeDinghy.create({ ...WATERCRAFT_INPUTS.dinghy }),
      AutoMovieArchetypeDinghy.create({ ...WATERCRAFT_INPUTS.dinghy, detail: "high" }));
  });

  test("draw the Pungo 120's and the double scull's length and hang the dinghy's rudder at its stern", (): void => {
    const length = (declaration: Parameters<typeof prepareArchetype>[0]): number =>
      archetypeExtent(prepareArchetype(declaration).reader, "z").size;
    near(length(AutoMovieArchetypeKayak.create({ })), 3.66, "kayak length");
    near(length(AutoMovieArchetypeDoubleScull.create({ })), 9.4, "scull length");
    const dinghy = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeDinghy.create({ ...WATERCRAFT_INPUTS.dinghy })),
    ).model;
    // Half of the RS Feva's 3.64 m behind its middle.
    near(
      dinghy.affordances.find(({ id }) => id === "rudder")!.frame.translation.z,
      -1.82,
      "rudder",
      1e-12,
    );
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
