import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeShuttlecock } from "./AutoMovieArchetypeShuttlecock";

function mean(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    points.reduce(
      (sum, point) => AutoMovieGeometryVector3.add(sum, point),
      AutoMovieGeometryVector3.create(0, 0, 0),
    ),
    1 / points.length,
  );
}

test("sets sixteen feathers on a cork base standing on the origin at its drawn diameter", (): void => {
  // BWF Laws of Badminton, Law 2.2: 16 feathers fixed in the base.
  for (const seed of [1, 2, 3]) {
    const shuttle = requireArchetypeFixture(
      AutoMovieArchetypeShuttlecock.create({}, seed),
    );
    const feathers = shuttle
      .shapes()
      .filter(({ id }) => id.startsWith("feather"));
    assert.equal(feathers.length, 16, `seed ${seed}`);
    const cork = archetypeExtent(shuttle, "y", ["cork"]);
    assert.ok(Math.abs(cork.low) <= 1e-12, `seed ${seed}`);
    assert.ok(
      Math.abs(cork.size - shuttle.dimensions.corkDiameter!) <= 1e-12,
      `seed ${seed}`,
    );
  }
});

test("lays each feather its drawn length from the base's top to its tip, the tips on the skirt's circle", (): void => {
  for (const seed of [1, 2, 3]) {
    const shuttle = requireArchetypeFixture(
      AutoMovieArchetypeShuttlecock.create({}, seed),
    );
    const { corkDiameter, featherLength, skirtDiameter } = shuttle.dimensions;
    for (const shape of shuttle.shapes()) {
      if (!shape.id.startsWith("feather")) continue;
      assert.equal(shape.kind, "hull", shape.id);
      if (shape.kind !== "hull") continue;
      const points: IAutoMovieVector3[] = shape.points.map((point) =>
        AutoMovieGeometryVector3.add(
          shape.transform.position,
          AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, point),
        ),
      );
      const y = archetypeExtent(shuttle, "y", [shape.id]);
      const middle: number = (y.low + y.high) / 2;
      const root = mean(points.filter((point) => point.y < middle));
      const tip = mean(points.filter((point) => point.y >= middle));
      // The share of the quill line above the cork's top.
      const above: number = (y.high - corkDiameter!) / (y.high - y.low);
      const label: string = `seed ${seed} ${shape.id}`;
      assert.ok(
        Math.abs(
          AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip, root)) *
            above -
            featherLength!,
        ) <= 1e-9,
        `${label} length`,
      );
      assert.ok(
        Math.abs(Math.hypot(tip.x, tip.z) - skirtDiameter! / 2) <= 1e-9,
        `${label} tip circle`,
      );
    }
  }
});

test("points the grip and the strike face down through the cork, which leads in flight", (): void => {
  const shuttle = requireArchetypeFixture(
    AutoMovieArchetypeShuttlecock.create({}, 1),
  );
  for (const id of ["grip", "strike"] as const)
    assert.ok(
      Math.abs(
        AutoMovieArchetypeFrame.axis(shuttle.affordance(id).frame, "y").y + 1,
      ) <= 1e-12,
      `${id} faces down`,
    );
  const across: number = archetypeExtent(shuttle, "x", ["cork"]).size;
  assert.ok(Math.abs(shuttle.affordance("grip").aperture! - across) <= 1e-12);
});
