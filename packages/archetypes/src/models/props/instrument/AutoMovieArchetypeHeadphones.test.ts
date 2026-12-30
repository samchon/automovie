import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeHeadphones } from "./AutoMovieArchetypeHeadphones";

const { REFERENCE, create } = AutoMovieArchetypeHeadphones;

describe("AutoMovieArchetypeHeadphones", () => {
  for (const kind of ["onEar", "overEar"] as const)
    for (const spread of [0.02, 0.04])
      test(`${kind} widens to ${spread} metres at each ear seat`, () => {
        const pair = prepareStationery(create({ kind, ...REFERENCE[kind], spread }), true);
        const half = REFERENCE[kind].width / 2;
        let previous = 0;
        for (const share of [0, 0.25, 0.5, 0.75, 1]) {
          const posed = requireArchetypeFixture(
            pair.reader.read({ type: "pose", state: { spread: [share] } }),
          );
          const left = stationerySite(posed, "leftEarSeat").frame.translation.x;
          const right = stationerySite(posed, "rightEarSeat").frame.translation.x;
          assert.ok(Math.abs(left + right) < 1e-8, `seats at ${left}, ${right}`);
          assert.ok(left > previous, `the seat moved out at ${share}`);
          if (share === 0 || share === 1)
            assert.ok(Math.abs(left - half - share * spread) < 1e-8, `seat at ${left}`);
          else assert.ok(left < half + spread);
          previous = left;
        }
      });

  test("a fitted band keeps the chosen seats, shell, sleeves and crown at both details", () => {
    const colors = { pad: "#ba3278", arm: "#0653bd", band: "#973cab", cup: "#45efa5" };
    const own = {
      ...REFERENCE.onEar, kind: "onEar", width: 0.14, padThickness: 0.012,
      crownPad: 0.006, spread: 0.03, colors, id: "fitted",
    } as const;
    const build = {
      sleeve: 1.5, crown: 45, foam: 0.3,
      shell: [{ at: 0, radius: 0.7 }, { at: 0.5, radius: 0.9 }, { at: 1, radius: 0.9 }],
    };
    for (const detail of ["low", "high"] as const) {
      const { reader, model, site } = prepareArchetype(create({ ...own, build, detail }));
      assert.equal(model.id, "fitted");
      const close = (found: number, expected: number): void =>
        assert.ok(Math.abs(found - expected) < 1e-7, `${detail} ${found}, expected ${expected}`);
      // Standing the shorter shell on the table moves the entire pair.
      close(site("leftEarSeat").y, 0.9 * 0.033);
      close(site("headWear").y - site("leftEarSeat").y, 0.033 + 0.115 - 0.006);
      close(site("leftEarSeat").x, 0.07);
      close(site("leftEarSeat", { spread: [1] }).x, 0.1);
      close(site("rightEarSeat", { spread: [1] }).x, -0.1);
      close(site("leftCup").x, 0.07 + 0.012 + 0.024);
      close(archetypeExtent(reader, "y", ["sleeveLeft"]).size, 1.5 * 0.015);
      close(archetypeExtent(reader, "y", ["cupLeft"]).size, 0.9 * 0.066);
      for (const [id, expected] of [
        ["crownPad", colors.pad], ["cupLeft", colors.cup],
        ["armRight", colors.arm], ["sleeveRight", colors.band],
      ] as const) {
        const pieces = model.parts.filter((part) => part.id.includes(id) &&
          model.materials.find(({ id }) => id === part.material)?.opacity !== 0);
        assert.ok(pieces.length > 0, id);
        for (const piece of pieces)
          assert.equal(model.materials.find(({ id }) => id === piece.material)?.baseColor.hex, expected, piece.id);
      }
      const stock = prepareArchetype(create({ ...own, detail, build: { ...build, foam: 0.2, crown: 60 } }));
      const cushionMass = (pair: typeof model): number => pair.parts
        .filter(({ id }) => id.includes("cushionLeft"))
        .reduce((sum, { id }) => sum + pair.masses[id]!, 0);
      assert.ok(cushionMass(model) > cushionMass(stock.model));
      assert.ok(archetypeExtent(reader, "x", ["crownPad"]).size <
        archetypeExtent(stock.reader, "x", ["crownPad"]).size);
    }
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
