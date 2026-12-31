import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";

describe("AutoMovieArchetypeWheelchair", (): void => {
  test("keys the sheet's ranges by the names of its models and reports a nonpositive footrest reach", (): void => {
    for (const kind of ["selfPropelled", "transport"] as const) {
      const ranges = AutoMovieArchetypeWheelchair.RANGES[kind];
      assert.deepEqual(
        Object.keys(ranges),
        Object.keys(AutoMovieArchetypeWheelchair.MODELS[kind]),
      );
      const drop = ranges["ergo3-410-7"]!.footDrop!;
      assert.ok(Math.abs(drop.minimum - 0.385) <= 1e-12, kind);
      assert.ok(Math.abs(drop.maximum - 0.46) <= 1e-12, kind);
      refusePart(
        AutoMovieArchetypeWheelchair.part({ kind, model: "ergo3-410-7", footDrop: -1 }),
        /positive|clear|footDrop/i,
      );
    }
  });

  test("keeps a six-inch caster model on its transport sheet", () => {
    const model = "ergo3-410-6";
    readPart(AutoMovieArchetypeWheelchair.part({ kind: "transport", model }), (chair) => {
      assert.ok(Math.abs(chair.weigh().mass - 12.1) <= 1e-9);
      assert.equal(chair.sites().includes("leftRimGrip"), false);
    });
    refusePart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", model }), /model|ergo3-410-6/);
  });

  test("turns its two rear wheels about one axle and gives the self-propelled one handrims", (): void => {
    const fixture = openPartFixture({
      selfPropelled: AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled" }),
      transport: AutoMovieArchetypeWheelchair.part({ kind: "transport" }),
    });
    try {
      const selfAffordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "selfPropelled" },
          { type: "affordances" },
        ),
      );
      const rim = selfAffordances.find(({ id }) => id === "leftRimGrip");
      assert.ok(rim !== undefined, "self-propelled chair has leftRimGrip");
      assert.equal(rim.surface?.type, "line");
      assert.equal(rim.surface.closed, true);
      for (const point of rim.surface.points)
        assert.ok(Math.abs(Math.hypot(point.x, point.z) - 0.26) <= 1e-6);
      assert.ok(!fixture.sites("transport").includes("leftRimGrip"));
    } finally {
      fixture.close();
    }
  });

  test("leaves the handrims and the colors to its author", (): void => {
    const fixture = openPartFixture({
      noRims: AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", handrims: false }),
      painted: AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", colors: { frame: "#aa0000" } }),
    });
    try {
      assert.ok(!fixture.sites("noRims").includes("leftRimGrip"));
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "painted" },
          { type: "scene" },
        ),
      );
      const hexes = new Set(
        scene.materials
          .map(({ baseColor }) => baseColor.hex)
          .filter((hex): hex is string => hex !== null),
      );
      assert.ok(hexes.has("#aa0000"));
      for (const hex of hexes) assert.match(hex, /^#[0-9a-f]{6}$/i);
    } finally {
      fixture.close();
    }
  });

  test("its axles turn freely, except the wheels a lock can hold", (): void => {
    readPart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", wheelLocks: false }), (free) => {
      free.port("base", {
        leftSpin: 45,
        rightSpin: 45,
        leftCasterSpin: 45,
        rightCasterSpin: 45,
      });
    });
    readPart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", wheelLocks: true }), (locked) => {
      locked.locks({ leftWheelLock: 30 }, { leftWheelLock: 30, leftSpin: 15 });
      locked.locks({ rightWheelLock: 30 }, { rightWheelLock: 30, rightSpin: 15 });
      locked.port("base", {
        leftWheelLock: 30,
        rightWheelLock: 30,
        leftCasterSpin: 45,
        rightCasterSpin: 45,
      });
    });
  });
});
