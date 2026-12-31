import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";

test("lays a zabuton and stands a pouf with a seat and an edge to carry by", (): void => {
  readPart(AutoMovieArchetypeFloorCushion.part(), (zabuton) => {
    zabuton.spans([-0.275, 0, -0.295], [0.275, 0.08, 0.295]);
    assert.ok(Math.abs(zabuton.weigh().mass - 1) <= 1e-9);
    assert.deepEqual(zabuton.sites(), ["edgeGrip", "seat"]);
    zabuton.stands("seat", [0, 0.08, 0.1475], [0, 1, 0]);
    zabuton.stands("edgeGrip", [0.253, 0.04, 0], [1, 0, 0]);
  });
  readPart(AutoMovieArchetypeFloorCushion.part({ kind: "pouf" }), (pouf) => {
    assert.ok(Math.abs(pouf.weigh().mass - 5) <= 1e-9);
    assert.deepEqual(pouf.sites(), ["edgeGrip", "seat"]);
    // The flat inside a rounded rim of 10 cm.
    pouf.stands("seat", [0, 0.35, 0.175], [0, 1, 0]);
    // The middle of a handle of 2 cm that reaches 6 cm out.
    pouf.stands("edgeGrip", [0.325, 0.175, 0], [1, 0, 0]);
  });
});

test("leans a sitter on the round bolster of a bean bag", (): void =>
  readPart(AutoMovieArchetypeFloorCushion.part({ kind: "beanBag" }), (bag) => {
    assert.ok(Math.abs(bag.weigh().mass - 6) <= 1e-9);
    assert.deepEqual(bag.sites(), ["backBolster", "edgeGrip", "seat"]);
    bag.stands("seat", [0, 0.3, 0.288], [0, 1, 0]);
    // A roll of 0.3 m whose top is half of 0.5 m over the seat.
    bag.stands("backBolster", [0, 0.4, -0.15], [0, 0, 1]);
    // The bag is widest at 0.42 of its height.
    bag.stands("edgeGrip", [0.5, 0.126, 0], [1, 0, 0]);
  }));

test("lets the crown of a bean bag down under a sitter", (): void =>
  readPart(AutoMovieArchetypeFloorCushion.part({ kind: "beanBag", sink: 0.08 }), (bag) => {
    for (const port of ["seat", "backBolster"])
      bag.shifts(port, { bolsterSink: 0.08 }, [0, -0.08, 0]);
    bag.shifts("edgeGrip", { bolsterSink: 0.08 }, [0, 0, 0]);
    bag.refuses({ bolsterSink: 0.081 }, { bolsterSink: -0.001 });
    assert.ok(Math.abs(bag.weigh().mass - 6) <= 1e-9);
  }));

test("refuses a bean bag without a height", (): void =>
  refusePart(AutoMovieArchetypeFloorCushion.part({ kind: "beanBag", height: 0 }), /heights must increase/));

test("a custom cover splits and carries at the seam below its widest ring", () =>
  readPart(AutoMovieArchetypeFloorCushion.part({
    kind: "beanBag",
    diameter: 1, height: 0.4, handleReach: 0.07, handleThickness: 0.02,
    mass: 7.5, sink: 0.09,
    slump: {
      below: [{ up: 0, out: 0.8 }],
      seam: { up: 0.25, out: 0.96 },
      above: [{ up: 0.5, out: 1 }, { up: 1, out: 0.6 }],
    },
  }), (bag) => {
    bag.stands("edgeGrip", [0.56, 0.1, 0], [1, 0, 0]);
    bag.stands("seat", [0, 0.4, 0.3], [0, 1, 0]);
    bag.shifts("seat", { bolsterSink: 0.09 }, [0, -0.09, 0]);
    bag.shifts("edgeGrip", { bolsterSink: 0.09 }, [0, 0, 0]);
    bag.refuses({ bolsterSink: 0.091 });
    assert.ok(Math.abs(bag.weigh().mass - 7.5) <= 1e-9);
  }));

test("couples a laden bean bag's load channel to bolsterSink and applies zabuton seam and colors", () => {
  const zabuton = AutoMovieArchetypeFloorCushion.part({
    kind: "zabuton",
    seam: 0.012,
    colors: { cover: "#224466" },
  });
  const cushionLeaf = zabuton.uses["body-cushion"]!.part;
  assert.ok(cushionLeaf.type === "leaf");
  assert.equal(cushionLeaf.element.color, "#224466");
  assert.equal(cushionLeaf.drawing?.type, "finish");

  const bag = AutoMovieArchetypeFloorCushion.part({
    kind: "beanBag",
    height: 0.4,
    colors: { cover: "#556677", handle: "#112233" },
    laden: [{ up: 0, out: 0.9 }, { up: 0.75, out: 0.8 }],
  });
  assert.ok("load" in (bag.controls ?? {}));
  assert.equal(bag.rig?.channels?.[0]?.id, "load");
  assert.equal(bag.rig?.couplings?.[0]?.type, "table");
  const bellyLeaf = bag.uses["body-belly"]!.part;
  assert.ok(bellyLeaf.type === "leaf" && bellyLeaf.element.color === "#556677");
  readPart(bag, (part) => {
    assert.ok(Math.abs(part.follows("bolsterSink", "load", 1) - 0.1) <= 1e-9);
  });
});
