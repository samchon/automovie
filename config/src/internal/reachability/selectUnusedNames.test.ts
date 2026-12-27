import assert from "node:assert/strict";
import { test } from "vitest";

import type { INameUses } from "./INameUses";
import { collectNameUses } from "./collectNameUses.ts";
import { selectUnusedNames } from "./selectUnusedNames.ts";
import { unusedByPackage } from "./unusedByPackage.ts";

const NAMES: readonly string[] = [
  "Circle.area",
  "Circle.turn",
  "Solids.Box.fill",
  "measure",
];

test("outside uses agree with a scan per package while reading each text at most once", () => {
  const texts = [
    { owner: "a", program: true, text: "Circle.area(); Circle.area(); // Box.fill();" },
    { owner: "b", program: true, text: "import { Circle as Shape } from 'lib'; Shape.area();" },
    { owner: "c", program: true, text: "const turn = 2; /* measure */" },
    { owner: null, program: false, text: "// Solids.Box?.fill()" },
    { owner: "a", program: true, text: "measure();" },
    { owner: "c", program: true, text: "measure();" },
  ];
  for (const asked of [["a"], ["c", "b"], ["c", "a", "b", "d"]]) {
    const names = new Map(asked.map((folder) => [folder, NAMES] as const));
    let reads = 0;
    const result = unusedByPackage(names, texts.map((
      { owner, text, program },
    ) => ({
      owner, program, get text() { ++reads; return text; },
    })));
    assert.equal(reads, texts.filter(({ owner }) => asked.some((folder) => folder !== owner)).length);
    assert.deepEqual([...result.keys()], asked);
    for (const folder of asked) {
      const scan: INameUses = { words: new Set(), whole: new Set(), members: new Set() };
      for (const { owner, text, program } of texts)
        if (owner !== folder) collectNameUses(scan, text, program);
      assert.deepEqual(result.get(folder), selectUnusedNames(NAMES, scan));
    }
  }
});

function unused(text: string, program: boolean = true): string[] {
  const uses: INameUses = {
    words: new Set(),
    whole: new Set(),
    members: new Set(),
  };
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
  assert.deepEqual(
    unused(`import { Circle } from "shapes"; const turn = 1;`),
    NAMES,
  );
});

test("an owner that stands whole may give any member whose word stands", () => {
  const rest: string[] = ["Circle.area", "Solids.Box.fill", "measure"];
  assert.deepEqual(unused(`const { turn } = Circle;`), rest);
  assert.deepEqual(
    unused(`import { Circle as C } from "shapes"; C.turn();`),
    rest,
  );
});

test("a comment uses nothing in a program, and a page counts whole", () => {
  const text: string = '// Circle.turn\n/* measure */ const at = "https://a.b"; Circle.area(1);';
  assert.deepEqual(unused(text), ["Circle.turn", "Solids.Box.fill", "measure"]);
  assert.deepEqual(unused(text, false), ["Solids.Box.fill"]);
});
