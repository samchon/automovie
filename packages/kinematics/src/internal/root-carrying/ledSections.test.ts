import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRootSection } from "./IRootSection";
import { ledSections } from "./ledSections";

const section = (start: number, end: number, by: IRootSection["by"] = "rest", body: number = 0): IRootSection => ({
  body, interval: { start, end }, holder: -1, depth: 0, by,
});
const led = (start: number, end: number, body: number = 0) => ({ body, interval: { start, end } });
const timesOf = (sections: readonly IRootSection[]) => sections.map(({ by, interval: { start, end } }) => [by, start, end]);

describe("The sections of a root that a mass or a way leads", (): void => {
  test("one that is led for its whole time is one", (): void => {
    assert.deepEqual(timesOf(ledSections([section(0, 4)], [led(0, 4)])), [["base", 0, 4]]);
    assert.deepEqual(timesOf(ledSections([section(1, 3)], [led(0, 4)])), [["base", 1, 3]]);
    // Two times that meet or lie in each other lead it all the time.
    assert.deepEqual(timesOf(ledSections([section(0, 4)], [led(0, 2), led(2, 4)])), [["base", 0, 4]]);
    assert.deepEqual(timesOf(ledSections([section(0, 4)], [led(0, 4), led(1, 2)])), [["base", 0, 4]]);
  });

  test("one that is led for a part of it stands for the rest", (): void => {
    assert.deepEqual(timesOf(ledSections([section(0, 4)], [led(0, 1), led(3, 4)])), [["base", 0, 1], ["rest", 1, 3], ["base", 3, 4]]);
  });

  test("the last one that leads it says in which axes, and no two axes are joined", (): void => {
    const onBearer = (start: number, end: number) => ({ ...led(start, end), in: "bearer" as const });
    const axesOf = (sections: readonly IRootSection[]) => sections.map(({ in: axes, interval: { start, end } }) => [axes, start, end]);
    assert.deepEqual(axesOf(ledSections([section(0, 4)], [led(0, 4), onBearer(1, 3)])), [[undefined, 0, 1], ["bearer", 1, 3], [undefined, 3, 4]]);
    assert.deepEqual(axesOf(ledSections([section(0, 4)], [onBearer(0, 4), led(2, 4)])), [["bearer", 0, 2], [undefined, 2, 4]]);
    assert.deepEqual(axesOf(ledSections([section(0, 4)], [onBearer(0, 2), onBearer(2, 4)])), [["bearer", 0, 4]]);
  });

  test("another body, and what has a place already, stay as they are", (): void => {
    assert.deepEqual(timesOf(ledSections([section(0, 4)], [led(0, 4, 1)])), [["rest", 0, 4]]);
    const held: IRootSection = section(0, 4, 7);
    assert.equal(ledSections([held], [led(0, 2)])[0], held);
  });

  test("a time without length is led at its one second", (): void => {
    assert.deepEqual(timesOf(ledSections([section(2, 2)], [led(0, 4)])), [["base", 2, 2]]);
    assert.deepEqual(timesOf(ledSections([section(2, 2)], [])), [["rest", 2, 2]]);
  });
});
