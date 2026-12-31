import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";

describe("AutoMovieArchetypeSeesaw", (): void => {
  for (const length of [2.8, 3.8]) {
    const inputs = { ...PLAYGROUND_INPUTS.seesaw, length };
    const part = AutoMovieArchetypeSeesaw.part(inputs);

    test(`lays the beam's middle on its pivot (length ${length})`, (): void => {
      const fixture = openPartFixture({ seesaw: part });
      try {
        assert.ok(Math.abs(fixture.weigh("seesaw").mass - inputs.mass) <= 1e-6);
        const { min, max } = fixture.extent("seesaw");
        assert.ok(Math.abs(max.z - min.z - length) <= 1e-6);
        assert.ok(Math.abs(min.z + max.z) <= 1e-6);
      } finally {
        fixture.close();
      }
    });

    test(`seats a rider at each end, facing the pivot behind a handle (length ${length})`, (): void => {
      readPart(part, (seesaw) => {
        for (const [seat, handles, end] of [
          ["frontSeat", ["frontLeftGrip", "frontRightGrip"], 1],
          ["rearSeat", ["rearLeftGrip", "rearRightGrip"], -1],
        ] as const) {
          const at = seesaw.port(seat).at;
          assert.ok(end * at[2] > 0, `${seat} on its end`);
          for (const handle of handles) {
            const grip = seesaw.port(handle).at;
            assert.ok(end * grip[2] < end * at[2], `${handle} inboard of ${seat}`);
            assert.ok(grip[1] > at[1], `${handle} above ${seat}`);
          }
        }
      });
    });

    test(`preserves dual detail invariance (length ${length})`, (): void => {
      assertPartDetail(part, {
        ports: ["frontSeat", "rearSeat", "frontLeftGrip"],
        state: { beam: 10 },
        label: `seesaw-${length}`,
      });
    });
  }

  test("stops each lower corner on the ground as the beam turns", (): void => {
    // At 30 degrees the end drops 0.75 m and half the thickness projects onto Y.
    const pivot = 0.75 + 0.05 * Math.sqrt(3);
    const model = prepareArchetype(AutoMovieArchetypeSeesaw.create({
      ...PLAYGROUND_INPUTS.seesaw, pivot, length: 3, beamDepth: 0.2,
    }));
    const beam = model.affordance("beam");
    assertNear(beam.travel!, 30, "front ground stop");
    assertNear(beam.reverse!, 30, "rear ground stop");
    for (const angle of [-beam.reverse!, -15, 0, 15, beam.travel!]) {
      const state = { beam: [angle] };
      const radians = angle * Math.PI / 180;
      const c = Math.cos(radians);
      const s = Math.sin(radians);
      const support = archetypeExtent(model.reader, "y", ["post"], state);
      assertNear(support.low, 0, "fixed foot");
      assertNear(support.high, pivot - 0.1, "beam support");
      const lower = archetypeExtent(model.reader, "y", ["beam"], state).low;
      assertNear(lower, pivot - 0.1 * c - 1.5 * Math.abs(s), "lower beam edge");
      for (const [end, sign] of [["front", 1], ["rear", -1]] as const) {
        // Each rider faces the centre. The seat's inboard edge is 1.2 m from the pivot.
        for (const [site, x, y, z] of [
          [`${end}Seat`, 0, 0.14, sign * 1.2],
          [`${end}LeftGrip`, -sign * 0.12, 0.59, sign * 1.05],
          [`${end}RightGrip`, sign * 0.12, 0.59, sign * 1.05],
        ] as const) {
          const at = model.site(site, state);
          assertTriple([at.x, at.y, at.z], [x, pivot + y * c - z * s, y * s + z * c], site, 1e-9);
        }
      }
    }
    const part = AutoMovieArchetypeSeesaw.part({
      length: 3,
      beamDepth: 0.2,
      pivot,
      seatThickness: 0.04,
      seatDepth: 0.3,
    });
    const fixture = openPartFixture({ seesaw: part });
    try {
      const joints = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "seesaw" },
        { type: "joints" },
      ));
      const range = joints.find(({ id }) => id.endsWith("beam"))?.axes[0]?.range;
      assert.ok(range);
      for (const [seat, angle, expected] of [
        ["frontSeat", range[1], 30],
        ["rearSeat", range[0], -30],
      ] as const) {
        assert.ok(Math.abs(angle - expected) <= 1e-12, `${seat} contact at ${angle} degrees`);
        const position = fixture.port("seesaw", seat, { beam: angle }).at;
        assert.ok(Math.abs(position[1] - (pivot + 0.07 * Math.sqrt(3) - 0.6)) <= 1e-9);
      }
    } finally {
      fixture.close();
    }
    readPart(part, (seesaw) => seesaw.refuses({ beam: 30.01 }, { beam: -30.01 }));
  });

  test("reports a beam on the ground, inside its post or with crossing handles", (): void => {
    const { seesaw } = PLAYGROUND_INPUTS;
    for (const [change, reason, constraint] of [
      [{ pivot: seesaw.beamDepth / 4 }, /ground|pivot|positive/i, "The beam rocks above the ground."],
      [{ length: seesaw.postWidth / 2 }, /post|length|pivot/i, "The beam reaches beyond its post."],
      [{ length: 2 * seesaw.seatDepth }, /pivot|sides|seat/i, "The two handles stand on their own sides of the pivot."],
      [{ gripOffset: 0.05 }, /post|grip|offset/i, "Each hand holds the bar on its own side of the post."],
    ] as const) {
      const params = { ...seesaw, ...change };
      const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeSeesaw.create(params));
      assert.ok(!result.success && result.value, constraint);
      assert.ok(result.errors.some((error) => error.reason.includes(constraint)), JSON.stringify(result.errors));
      refusePart(AutoMovieArchetypeSeesaw.part(params), reason);
    }
  });

  test("poses both rock travel ends and honours custom geometry, masses and colors", (): void => {
    const colors = { post: "#223344", beam: "#774411", seat: "#cc3322", handle: "#8899aa" } as const;
    const custom = {
      ...PLAYGROUND_INPUTS.seesaw,
      postWidth: 0.24,
      beamWidth: 0.16,
      beamDepth: 0.1,
      seatWidth: 0.34,
      seatDepth: 0.34,
      seatThickness: 0.05,
      handleRise: 0.48,
      handleInset: 0.18,
      handleDiameter: 0.036,
      gripLength: 0.12,
      mass: 80,
      beamMass: 36,
      colors,
    };
    const part = AutoMovieArchetypeSeesaw.part(custom);
    const fixture = openPartFixture({ seesaw: part });
    try {
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "seesaw" },
          { type: "joints" },
        ),
      );
      const beamJoint = joints.find((j) => j.id.endsWith("beam"));
      const range = beamJoint?.axes[0]?.range;
      assert.ok(range !== undefined && range !== null);
      const [minDeg, maxDeg] = range;
      assert.ok(maxDeg > 15 && maxDeg < 25 && Math.abs(minDeg + maxDeg) <= 1e-6, `range=${JSON.stringify(range)}`);
      readPart(part, (seesaw) => {
        const restFront = seesaw.port("frontSeat").at;
        const downFront = seesaw.port("frontSeat", { beam: maxDeg }).at;
        const upFront = seesaw.port("frontSeat", { beam: minDeg }).at;
        assert.ok(downFront[1] < restFront[1] - 0.3, "front lowers at positive travel end");
        assert.ok(upFront[1] > restFront[1] + 0.3, "front rises at negative travel end");
        seesaw.refuses({ beam: maxDeg + 1 }, { beam: minDeg - 1 });
      });

      assert.ok(Math.abs(fixture.weigh("seesaw").mass - 80) <= 1e-6);
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "seesaw" },
          { type: "affordances" },
        ),
      );
      const frontSeat = affordances.find(({ id }) => id === "frontSeat")!;
      assert.ok(Math.abs(frontSeat.width! - 0.34) <= 1e-6);
      assert.ok(Math.abs(frontSeat.depth! - 0.34) <= 1e-6);
      const leftGrip = affordances.find(({ id }) => id === "frontLeftGrip")!;
      assert.ok(Math.abs(leftGrip.width! - 0.12) <= 1e-6);
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "seesaw" },
          { type: "scene" },
        ),
      );
      const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
      for (const hex of Object.values(colors)) assert.ok(hexes.has(hex), `missing color ${hex}`);
    } finally {
      fixture.close();
    }
  });
});
