import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";

const GRIP = 0.035;

describe("AutoMovieArchetypeScrewdriver", (): void => {
  test("cuts a cross or a slot at the tip of a shank of the author's sizes", (): void => {
    const own = { length: 0.3, shankDiameter: 0.008, tipLength: 0.01, tipThickness: 0.0016 };
    const y: number = own.length - 0.5 * own.tipLength;
    const far: number = 0.3 * own.shankDiameter;
    for (const tip of ["cross", "slot"] as const) {
      const count = crossedFaces(
        AutoMovieArchetypeScrewdriver.create({ gripDiameter: GRIP, tip, blade: 0.2, mass: 0.18, ...own }),
      );
      const parts = tip === "cross" ? ["shank", "tip", "tipAcross"] : ["shank", "tip"];
      assert.ok(count(parts, { x: far, y, z: -0.02 }, { x: far, y, z: 0.02 }) >= 2, `${tip} has a blade along X`);
      const beside: number = count(parts, { x: -0.02, y, z: far }, { x: 0.02, y, z: far });
      if (tip === "cross") assert.ok(beside >= 2, "a cross has one along Z too");
      else assert.equal(beside, 0, "a slot has none along Z");
      assert.equal(
        count(parts, { x: far, y, z: far }, { x: 0.02, y, z: 0.02 }),
        0,
        `${tip} is cut away between its blades`,
      );
    }
  });

  test("reports a shank thicker than its handle and a point thicker than its shank", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeScrewdriver.create({ gripDiameter: GRIP, shankDiameter: 0.04 }),
      "The shank enters the handle.",
    );
    assertArchetypeFault(
      AutoMovieArchetypeScrewdriver.create({ gripDiameter: GRIP, tipThickness: 0.006 }),
      "The point's blades are cut from the shank.",
    );
  });

  test("builds Klein's 603-4 unseeded, held round the handle under its shank", (): void => {
    // Klein Tools 603-4: 8.25 in overall, a 4 in shank and 4 oz (kleintools.com).
    const root: number = 4.25 * AutoMovieArchetypeUnits.INCH;
    const { model, reader } = prepareStationery(AutoMovieArchetypeScrewdriver.create({ gripDiameter: GRIP }));
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, not ${expected}`);
    const shank = archetypeExtent(reader, "y", ["shank"]);
    same(shank.high, 8.25 * AutoMovieArchetypeUnits.INCH, "the tip");
    same(shank.low, root, "the shank's root");
    const handle = archetypeExtent(reader, "y", ["handle"]);
    same(handle.low, 0, "the handle from Y zero");
    same(handle.high, root, "to the shank");
    same(archetypeExtent(reader, "x", ["handle"]).size, GRIP, "the handle's diameter");
    same(model.properties!.mass, 4 * AutoMovieArchetypeUnits.OUNCE, "Klein's weight");
    assert.equal(stationerySite(model, "face").symmetry, "round");
    const grip = stationerySite(model, "grip");
    same(grip.aperture!, GRIP, "round the handle");
    const out = AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 });
    same(AutoMovieGeometryVector3.distance(out, { x: 0, y: 0, z: -1 }), 0, "the grip faces -Z");
  });
});
