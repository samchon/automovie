import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";

const near = (actual: number, expected: number, what: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${what}: ${actual} vs ${expected}`);

test("a comb hangs evenly spaced teeth under its spine and combs with their tips", (): void => {
  const { model, reader } = prepareStationery(AutoMovieArchetypeComb.create({
    length: 0.18, width: 0.05, thickness: 0.004, mass: 0.03,
    toothHeight: 0.03, toothWidth: 0.0022, toothGap: 0.0028, toothThickness: 0.002,
  }));
  const row = model.parts.map(({ id }) => id).filter((id) => id.startsWith("tooth-"));
  // 177.8 mm hold 35 whole steps of 5 mm.
  assert.equal(row.length, 36);
  const spans = row
    .map((id) => archetypeExtent(reader, "z", [id]))
    .sort((left, right) => left.low - right.low);
  near(spans[0]!.low, 0, "a tooth at the near end");
  near(spans.at(-1)!.high, 0.18, "a tooth at the far end");
  spans.slice(1).forEach((tooth, index) => {
    const gap = tooth.low - spans[index]!.high;
    assert.ok(gap >= 0.0028 - 1e-12 && gap < 0.0028 + 0.005 / 35, `gap ${gap}`);
  });

  const spine = archetypeExtent(reader, "y", ["spine"]);
  const teeth = archetypeExtent(reader, "y", row);
  near(teeth.high, spine.low, "the teeth meet the spine");
  near(teeth.low, 0, "the tips rest on the table");
  const grip = stationerySite(model, "grip");
  near(grip.frame.translation.y, (spine.low + spine.high) / 2, "the grip in the spine");
  near(grip.length ?? 0, 0.18, "the grip along the comb");
  near(grip.aperture ?? 0, 0.004, "the grip across the spine");

  const face = stationerySite(model, "face");
  near(face.frame.translation.z, 0.09, "the face half way along");
  near(face.frame.translation.y, 0, "the face at the tips");
  near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).y, -1, "the face looks down");
  near(face.length ?? 0, 0.18, "the face along the comb");
});
