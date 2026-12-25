import assert from "node:assert/strict";
import { parseAst } from "vite";
import { describe, test } from "vitest";

import type { ISyntaxNode } from "./ISyntaxNode";
import { writeSourcePositions } from "./writeSourcePositions";

const FILE: string = "src/beat.ts";

describe("writeSourcePositions", () => {
  test("writes the line and column of each declaration and keeps every line", () => {
    const written: string = write(
      [
        "const walk: IWalk = {",
        '  type: "walk", id: "a", speed: 1,',
        "};",
        "build(x as T, { id: 'b' });",
      ].join("\r\n"),
    );
    assert.deepEqual(written.split("\r\n"), [
      `const walk: IWalk = {location:{file:"${FILE}",line:1,column:21},`,
      '  type: "walk", id: "a", speed: 1,',
      "};",
      `build(x as T, {location:{file:"${FILE}",line:4,column:15}, id: 'b' });`,
    ]);
  });

  test("writes a declaration inside another", () => {
    assert.equal(
      write('f({ id: "a", part: { type: "p", id: "b", size: 1 } });').match(
        /location:/gu,
      )?.length,
      2,
    );
  });

  test("leaves a stated position, a name and a row without a type", () => {
    for (const source of [
      'f({ id: "a", location });',
      'const name = { type: "joint", id: "a", scope };',
      'const row = { id: "a", value: 1 };',
      'const { type, id, speed } = walk;',
    ])
      assert.equal(write(source), source);
  });

  test("writes before a spread, so a position that is spread wins", () => {
    const written: string = write('const a = { type: "t", id: "a", ...rest };');
    assert.ok(written.indexOf("location:") < written.indexOf("...rest"));
  });

  test("returns a source that Node cannot strip unchanged", () => {
    const source: string = 'enum A { B }\nf({ id: "a" });';
    assert.equal(write(source), source);
  });

  test("gives the same source when it runs twice", () => {
    const once: string = write('f({ id: "a" });');
    assert.equal(write(once), once);
  });
});

function write(source: string): string {
  return writeSourcePositions(
    source,
    FILE,
    (code) => parseAst(code) as unknown as ISyntaxNode,
  );
}
