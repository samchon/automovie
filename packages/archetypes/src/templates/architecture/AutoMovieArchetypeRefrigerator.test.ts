import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";

/** The upper face of the divider: the floor, 87 of 302 parts of the room, and the divider. */
const DIVIDER = 0.08 + (87 / 302) * 1.74;

test("moves each handle of a refrigerator with its own door", (): void =>
  readPart(AutoMovieArchetypeRefrigerator.part(), (fridge) => {
    fridge.spans([-0.3, 0, 0], [0.3, 1.86, 0.66]);
    assert.ok(Math.abs(fridge.weigh().mass - 62) <= 1e-9);
    // The standard gives the hardware of a door 865 to 1220 mm above the floor.
    fridge.stands("fridgeGrip", [-0.2875, 1.0425, 0.6475], [0, 0, 1]);
    fridge.stands("freezerGrip", [-0.2875, DIVIDER - 0.15, 0.6475], [0, 0, 1]);
    // The hinges are at (0.3, 0.62), so each bar lies 0.5875 along the leaf and 0.0275 before it.
    const opened = [0.5875 + 0.0275, 0, 0.5875 - 0.0275] as const;
    fridge.shifts("fridgeGrip", { fridgeDoor: 90 }, opened);
    fridge.shifts("freezerGrip", { fridgeDoor: 90 }, [0, 0, 0]);
    fridge.shifts("freezerGrip", { freezerDoor: 90 }, opened);
    fridge.shifts("fridgeGrip", { freezerDoor: 90 }, [0, 0, 0]);
    fridge.refuses({ fridgeDoor: 90.1 }, { freezerDoor: -0.1 });
  }));

test("shares the room of a fridge evenly between its shelves", (): void => {
  for (const shelves of [4, 5])
    readPart(AutoMovieArchetypeRefrigerator.part({ build: { shelves } }), (fridge) => {
      const step = (1.82 - DIVIDER) / (shelves + 1);
      for (let shelf = 1; shelf <= shelves; ++shelf)
        fridge.stands(`shelf${shelf}`, [0, DIVIDER + shelf * step, 0.305], [0, 1, 0]);
      assert.equal(fridge.sites().length, shelves + 2);
    });
});

test("puts the handle of a fridge at the stated height within the range of its band", (): void => {
  for (const pullHeight of [0.865, 1.22])
    readPart(AutoMovieArchetypeRefrigerator.part({ pullHeight }), (fridge) =>
      fridge.stands("fridgeGrip", [-0.2875, pullHeight, 0.6475]),
    );
});

test("refuses a refrigerator no deeper than its doors and handles", (): void =>
  refusePart(AutoMovieArchetypeRefrigerator.part({ depth: 0.09 }), /positive/));

test("wires custom colors and specimen sizing onto a refrigerator declaration", (): void => {
  const custom = AutoMovieArchetypeRefrigerator.part({
    colors: { body: "#112233", metal: "#445566", shelf: "#778899" },
  });
  const colorOf = (id: string) => {
    const part = custom.uses[id]?.part;
    return part && "element" in part ? part.element.color : undefined;
  };
  assert.equal(colorOf("body-left"), "#112233");
  assert.equal(colorOf("fridgeDoor-leaf"), "#112233");
  assert.equal(colorOf("fridgeDoor-pull"), "#445566");
  assert.equal(colorOf("freezerDoor-pull"), "#445566");
  const shelfUse = custom.groups?.[0]?.each?.uses?.["body-shelf{shelf}"]?.part;
  assert.equal(shelfUse && "element" in shelfUse ? shelfUse.element.color : undefined, "#778899");

  const published = AutoMovieArchetypeRefrigerator.part();
  const specimen = AutoMovieArchetypeRefrigerator.part({ sizes: "specimen", width: 0.55, depth: 0.6, pullHeight: 0.9, mass: 40 });
  assert.ok(published.draw && "bands" in published.draw && published.draw.bands !== undefined);
  assert.ok(specimen.draw && (!("bands" in specimen.draw) || specimen.draw.bands === undefined));
  assert.equal(specimen.draw?.limits?.height?.required, true);
  refusePart(specimen, /height/i);
});
