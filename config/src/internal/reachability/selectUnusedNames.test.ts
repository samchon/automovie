import assert from "node:assert/strict";
import { test } from "vitest";

import type { INameUses } from "./INameUses";
import { collectNameUses } from "./collectNameUses.ts";
import { selectUnusedNames } from "./selectUnusedNames.ts";

const NAMES: readonly string[] = ["Circle.area", "Circle.turn", "Solids.Box.fill", "measure"];

function unused(text: string, program: boolean = true): string[] {
  const uses: INameUses = { words: new Set(), whole: new Set(), members: new Set() };
  collectNameUses(uses, text, program);
  return selectUnusedNames(NAMES, uses);
}

test("a member is used where it is taken from its owner", () => {
  const text: string = `import { Circle, measure } from "shapes";
    measure(Circle
      .area(2), Solids.Box?.fill);`;
  assert.deepEqual(unused(text), ["Circle.turn"]);
});

test("an import and a word of one member's name use nothing", () => {
  assert.deepEqual(unused(`import { Circle } from "shapes"; const turn = 1;`), NAMES);
});

test("an owner that stands whole may give any member whose word stands", () => {
  const rest: string[] = ["Circle.area", "Solids.Box.fill", "measure"];
  assert.deepEqual(unused(`const { turn } = Circle;`), rest);
  assert.deepEqual(unused(`import { Circle as C } from "shapes"; C.turn();`), rest);
});

test("a comment uses nothing in a program, and a page counts whole", () => {
  const text: string = "// Circle.turn\n/* measure */ const at = \"https://a.b\"; Circle.area(1);";
  assert.deepEqual(unused(text), ["Circle.turn", "Solids.Box.fill", "measure"]);
  assert.deepEqual(unused(text, false), ["Solids.Box.fill"]);
});
