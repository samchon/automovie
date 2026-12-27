import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeHeadphones } from "./AutoMovieArchetypeHeadphones";

const { REFERENCE, create } = AutoMovieArchetypeHeadphones;

describe("AutoMovieArchetypeHeadphones", () => {
  test("carries its cups apart on a band that widens", () => {
    const pair = prepareStationery(create({ kind: "onEar", ...REFERENCE.onEar, spread: 0.02 }), true);
    const seats = (spread: number): number[] => {
      const posed = requireArchetypeFixture(pair.reader.read({ type: "pose", state: { spread: [spread] } }));
      return ["leftEarSeat", "rightEarSeat"].map((id) => stationerySite(posed, id).frame.translation.x);
    };
    const [rest, wide] = [seats(0), seats(1)];
    assert.ok(wide[0]! - rest[0]! >= 0.02, `${rest} to ${wide}`);
    assert.ok(Math.abs(wide[0]! + wide[1]!) <= 1e-6, "both alike");
  });

  test("lays a flat pad or a ring on a cup and turns the arms as thick as stated", () => {
    for (const [pads, faces] of [["flat", 2], ["ring", 0]] as const) {
      const pair = create({ kind: "overEar", ...REFERENCE.overEar, pads, build: { arm: 0.7 } });
      const { reader } = prepareStationery(pair);
      const middle = (axis: "x" | "y" | "z"): number => {
        const { low, high } = archetypeExtent(reader, axis, ["cushionLeft"]);
        return (low + high) / 2;
      };
      const at = { y: middle("y"), z: middle("z") };
      const crossed = crossedFaces(pair)(["cushionLeft"], { ...at, x: middle("x") - 0.05 }, { ...at, x: middle("x") + 0.05 });
      assert.equal(crossed, faces, pads);
      const arm = archetypeExtent(reader, "z", ["armLeft"]).size;
      assert.ok(Math.abs(arm - 1.4 * REFERENCE.overEar.bandThickness) <= 1e-9, `${arm}`);
    }
  });
});
