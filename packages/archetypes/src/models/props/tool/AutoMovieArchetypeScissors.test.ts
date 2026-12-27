import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";

describe("AutoMovieArchetypeScissors", (): void => {
  test("crosses two halves on their pivot, so that parting the rings parts the blades", (): void => {
    const { model, reader } = prepareStationery(AutoMovieArchetypeScissors.create({}));
    const { blade, ring: bore, bow } = model.dimensions;
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, not ${expected}`);
    same(stationerySite(model, "pivot").frame.translation.z, 0, "the pivot at the origin");
    same(stationerySite(model, "cutEdge").frame.translation.z, blade! / 2, "the cut at mid-blade");
    for (const [id, part] of [
      ["fingerRing", "ring-finger"],
      ["thumbRing", "ring-thumb"],
    ] as const) {
      const hold = stationerySite(model, id);
      const x = archetypeExtent(reader, "x", [part]);
      const z = archetypeExtent(reader, "z", [part]);
      same(hold.frame.translation.x, (x.low + x.high) / 2, `${id} x`);
      same(hold.frame.translation.z, (z.low + z.high) / 2, `${id} z`);
      same(x.size, bore! + 2 * bow!, `${id} has a rim round the bore`);
    }
    assert.equal(stationerySite(model, "thumbRing").rides, "pivot");
    assert.equal(stationerySite(model, "fingerRing").rides, undefined);
    const open = { pivot: [30] };
    assert.ok(
      archetypeExtent(reader, "x", ["blade-upper"], open).high >
        archetypeExtent(reader, "x", ["blade-upper"]).high + 0.03,
      "the moving blade opens to +X",
    );
    assert.ok(
      archetypeExtent(reader, "x", ["ring-thumb"], open).low <
        archetypeExtent(reader, "x", ["ring-thumb"]).low - 0.03,
      "while its ring opens to -X",
    );
    same(
      archetypeExtent(reader, "y", ["blade-lower"]).high,
      archetypeExtent(reader, "y", ["blade-upper"]).low,
      "the two steels lie on each other in the pivot's plane",
    );
  });
});
