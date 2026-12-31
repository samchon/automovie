import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeShowcase } from "./AutoMovieArchetypeShowcase";

const INCH = 0.0254;
const POUND = 0.45359237;

test("slides the two rear panes of each listed showcase past each other", (): void => {
  for (const [model, length, mass] of [
    [undefined, 48, 170],
    ["PW/SC482", 48, 170],
    ["PW/SC702", 70, 190],
  ] as const)
    readPart(AutoMovieArchetypeShowcase.part({ model }), (showcase) => {
      const x = 0.5 * length * INCH;
      showcase.spans([-x, 0, -10 * INCH], [x, 38 * INCH, 10 * INCH]);
      assert.ok(Math.abs(showcase.weigh().mass - mass * POUND) <= 1e-6);
      const travel = x - 0.05;
      const slot = [x - 0.065, 0.1 + 0.5 * (38 * INCH - 0.106)] as const;
      showcase.stands("leftPull", [slot[0], slot[1], 0.003 - 10 * INCH], [0, 0, -1]);
      showcase.stands("rightPull", [-slot[0], slot[1], 0.013 - 10 * INCH], [0, 0, -1]);
      showcase.shifts("leftPull", { leftDoor: travel }, [-travel, 0, 0]);
      showcase.shifts("rightPull", { rightDoor: travel }, [travel, 0, 0]);
      showcase.shifts("rightPull", { leftDoor: travel }, [0, 0, 0]);
      showcase.refuses({ leftDoor: travel + 0.001 }, { rightDoor: -0.001 });
    });
});

test("shares the height of a showcase among its shelves", (): void => {
  const names = ["edge", "inside", "leftPull", "rightPull", "top"];
  const clear = 38 * INCH - 0.106;
  readPart(AutoMovieArchetypeShowcase.part(), (showcase) => {
    showcase.stands("top", [0, 38 * INCH, 0], [0, 1, 0]);
    showcase.stands("edge", [0, 38 * INCH, 10 * INCH]);
    showcase.stands("inside", [0, 0.1, 0], [0, 1, 0]);
    const z = 10 * INCH - 0.006 - 0.175;
    showcase.stands("shelf1", [0, 0.103 + clear / 3, z], [0, 1, 0]);
    showcase.stands("shelf2", [0, 0.103 + (2 * clear) / 3, z], [0, 1, 0]);
    assert.deepEqual(showcase.sites(), [...names, "shelf1", "shelf2"].sort());
  });
  readPart(AutoMovieArchetypeShowcase.part({ length: 1.5, mass: 82, shelves: 0 }), (showcase) => {
    showcase.stands("leftPull", [0.685, 0.1 + 0.5 * clear, 0.003 - 10 * INCH]);
    assert.deepEqual(showcase.sites(), names);
    assert.ok(Math.abs(showcase.weigh().mass - 82) <= 1e-9);
  });
  refusePart(AutoMovieArchetypeShowcase.part({ post: 24 * INCH }), /positive/);
});

test("exposes showcase fit constraints and omits the catalogue choice for specimen", (): void => {
  const custom = AutoMovieArchetypeShowcase.part({ model: "specimen", length: 1.5, shelfDepth: 0.5 });
  assert.equal(custom.draw?.constraints?.length, 6);
  const body = custom.uses.body!;
  assert.equal(body.draw, undefined);
  refusePart(custom, /The shelves end before the panes\./);
  refusePart(
    AutoMovieArchetypeShowcase.part({ trackGap: 0.02 }),
    /The two panes slide side by side within the posts\./,
  );
});
