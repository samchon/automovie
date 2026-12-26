import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

/** The handle's parts, and a long narrow knife of an author's own sizes. */
const HANDLE = ["scaleLeft", "scaleRight", "spacer"] as const;
const OWN: AutoMovieArchetypeFoldingKnife.IParams = {
  blade: 0.095,
  handle: 0.12,
  width: 0.026,
  thickness: 0.014,
  bladeThickness: 0.003,
  setback: 0.01,
  stud: 0.016,
  studRadius: 0.0025,
  mass: 0.13,
};

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function knife(params: AutoMovieArchetypeFoldingKnife.IParams = {}) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeFoldingKnife.create(params)),
  );
  const built = publication.model;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: built.affordances.map(({ id }) => id),
    }),
  );
  const { blade, handle, mass } = built.dimensions;
  assert.ok(blade !== undefined && handle !== undefined && mass !== undefined);
  const affordance = (id: AutoMovieArchetypeFoldingKnife.Affordance) =>
    built.affordances.find((contact) => contact.id === id)!;
  return {
    publication,
    built,
    reader,
    affordance,
    blade,
    handle,
    mass,
    pivot: affordance("blade").frame.translation.z,
  };
}

describe("AutoMovieArchetypeFoldingKnife", (): void => {
  test("runs the handle from the butt along +Z and folds the blade wholly inside it, back from the pivot", (): void => {
    const { built, reader, blade, handle, mass, pivot } = knife();
    const held = archetypeExtent(reader, "z", HANDLE);
    const folded = archetypeExtent(reader, "z", ["blade"]);
    assert.ok(
      Math.abs(held.low) <= 1e-12 && Math.abs(held.high - handle) <= 1e-12,
      "the handle's length from the butt",
    );
    assert.ok(pivot > held.low && pivot < held.high, "the pivot within the handle");
    assert.ok(Math.abs(folded.high - pivot) <= 1e-12, "the blade's root at the pivot");
    assert.ok(Math.abs(folded.size - blade) <= 1e-12, "the blade's length");
    assert.ok(folded.low >= held.low, "the folded point inside the handle");
    assert.ok(Math.abs(built.properties!.mass - mass) <= 1e-12, "the stated mass");
  });

  test("hinges the blade half a turn about X at the pivot, its point and stud riding it", (): void => {
    const { publication, affordance } = knife();
    const hinge = affordance("blade");
    assert.equal(hinge.kind, "hinge");
    assert.equal(hinge.travel, 180);
    // The ground blade is published as its convex cells.
    assert.deepEqual(
      [...hinge.parts!].sort(),
      [...publishedParts({ compiler, publication }, "blade"), "stud"].sort(),
    );
    near(
      hinge.frame.translation,
      { x: 0, y: 0, z: hinge.frame.translation.z },
      "the pivot on the handle's axis",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(hinge.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 1, y: 0, z: 0 },
      "the hinge axis",
    );
    assert.equal(affordance("tip").rides, "blade");
    assert.equal(affordance("stud").rides, "blade");
  });

  test("opens the blade along +Z so its point lies the blade's length beyond the pivot", (): void => {
    const { reader, blade, pivot } = knife();
    const openState = { blade: [180] } as const;
    const open = requireArchetypeFixture(
      reader.read({ type: "pose", state: openState }),
    );
    const point = open.affordances.find(({ id }) => id === "tip")!;
    near(
      point.frame.translation,
      { x: 0, y: 0, z: pivot + blade },
      "the open point",
    );
    const swung = archetypeExtent(reader, "z", ["blade"], openState);
    assert.ok(
      Math.abs(swung.low - pivot) <= 1e-12,
      "the open blade starts at the pivot",
    );
  });

  test("locks the open blade until the lock is released", (): void => {
    const lock = AutoMovieArchetypeFoldingKnife.create({}).rig?.couplings?.[0];
    assert.ok(lock?.type === "sum");
    assert.deepEqual(lock.range, { least: 180, most: 180 });
    assert.deepEqual(lock.while, [
      { coordinate: { of: "blade" }, range: { least: 180, most: 180 } },
      { coordinate: { of: "lockRelease" }, range: { least: 0, most: 0 } },
    ]);
  });

  test("grips the handle's whole length from its underside at its middle", (): void => {
    const { reader, affordance, handle } = knife();
    const grip = affordance("grip");
    const below = archetypeExtent(reader, "y", HANDLE).low;
    near(grip.frame.translation, { x: 0, y: below, z: handle / 2 }, "the grip");
    assert.ok(
      grip.length !== undefined && Math.abs(grip.length - handle) <= 1e-12,
      "the handle's whole length",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: -1, z: 0 },
      "taken from below",
    );
  });

  test("keeps the folded blade and its stud inside an open slot and grinds the edge", (): void => {
    for (const params of [{}, OWN]) {
      const { built, reader, blade, pivot } = knife(params);
      const { width, thickness, bladeWidth, bladeThickness, stud, studRadius } = built.dimensions;
      const across = archetypeExtent(reader, "x", ["blade"]);
      const left = archetypeExtent(reader, "x", ["scaleLeft"]);
      const right = archetypeExtent(reader, "x", ["scaleRight"]);
      assert.ok(Math.abs(across.size - bladeThickness!) <= 1e-9, "the blade's thickness");
      assert.ok(right.high < across.low && across.high < left.low, "the slot is wider than it");
      assert.ok(Math.abs(left.high - right.low - thickness!) <= 1e-9, "the handle's thickness");
      assert.ok(
        archetypeExtent(reader, "y", ["spacer"]).high < archetypeExtent(reader, "y", ["blade"]).low,
        "the edge clears the handle's back",
      );
      assert.ok(Math.abs(archetypeExtent(reader, "y", HANDLE).size - width!) <= 1e-9);
      // Straight down through the blade beside its middle, at the stud and past it.
      const crossed = crossedFaces(AutoMovieArchetypeFoldingKnife.create(params));
      const down = (parts: readonly string[], x: number, z: number): number =>
        crossed(parts, { x, y: width!, z }, { x, y: -width!, z });
      assert.equal(down(HANDLE, 0, pivot - 0.5 * blade), 2, "only the spacer below the slot");
      const front = archetypeExtent(reader, "y", ["scaleLeft"], {}).high;
      assert.ok(front > archetypeExtent(reader, "y", ["blade"]).high, "the spine lies in the slot");
      // The stud goes round over the scales and before the handle's end.
      for (const degrees of [0, 30, 60, 90, 120, 150, 180]) {
        const turn: number = (degrees * Math.PI) / 180;
        const pose = requireArchetypeFixture(
          reader.read({ type: "pose", state: { blade: [degrees] } }),
        );
        const at = pose.affordances.find(({ id }) => id === "stud")!.frame.translation;
        const half: number = 0.5 * bladeWidth!;
        near(
          at,
          {
            x: 0,
            y: half * Math.cos(turn) + stud! * Math.sin(turn),
            z: pivot + half * Math.sin(turn) - stud! * Math.cos(turn),
          },
          `the stud at ${degrees}`,
        );
        const over: boolean = at.y - studRadius! >= half - 2 * studRadius! - 1e-9;
        const before: boolean = at.z - studRadius! >= archetypeExtent(reader, "z", HANDLE).high - 1e-9;
        assert.ok(over || before, `the stud clears the handle at ${degrees}`);
      }
    }
  });

  test("reports a blade longer than its handle, too thick for it, and a stud that would strike it", (): void => {
    for (const [change, reason] of [
      [{ blade: 0.112 }, "The folded blade lies within the handle."],
      [{ bladeThickness: 0.012 }, "Two scales close round the blade."],
      [{ stud: 0.011 }, "The open blade's stud stands before the handle."],
      [{ studRadius: 0.0035 }, "The scales hold the pivot below the stud."],
    ] as const)
      assertArchetypeFault(AutoMovieArchetypeFoldingKnife.create({ ...OWN, ...change }), reason);
  });

  test("shapes the blade profile from custom shape parameters", (): void => {
    const stock = knife(OWN).built;
    const custom = knife({
      ...OWN,
      shape: { shoulder: 0.5, spine: 0.9, edge: -0.9, tip: 0.1, blunt: 0.08, grind: 0.8 },
    }).built;
    const bladeOf = (model: typeof stock) =>
      model.parts.filter(({ name }) => name === "blade");
    assert.ok(bladeOf(custom).length > 0);
    assert.notDeepEqual(bladeOf(custom), bladeOf(stock));
  });
});
