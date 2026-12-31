import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEnvironmentCaptureFault } from "./IEnvironmentCaptureFault";
import { reportFault } from "./reportFault";
import { takeDrawn } from "./takeDrawn";

const finding = (severity: "error" | "warning", path: string): IAutoMovieArchetypeError => ({
  domain: "archetype", kind: "parameter", severity, archetype: "test", axis: path, path,
  value: 0, expected: "a size", reason: `no ${path}`, fix: "State it.", feasible: null,
});

test("prints and throws lines that tell its findings apart", () => {
  const base = { ...finding("error", "width"), reason: "no\nwidth" };
  const source = (value: number): IAutoMovieArchetypeError["source"] => ({
    domain: "geometry", kind: "mesh", severity: "error", path: "shade",
    value, expected: "a surface", reason: "no surface", fix: "Close it.",
  });
  const errors = [
    base, { ...base, value: -1 },
    { ...base, value: new Map([["width", 0]]) },
    { ...base, value: new Map([["width", 0]]) },
    { ...base, source: source(1) }, { ...base, source: source(2) },
  ];
  const warning = { ...base, severity: "warning" as const };
  const faults: IEnvironmentCaptureFault[] = [];
  const lines: string[] = [];
  assert.throws(
    () => takeDrawn("lamp", { success: false, value: null, errors: [...errors, base], warnings: [warning] }, faults),
    (thrown: Error) => {
      assert.equal(thrown.cause, faults);
      assert.equal(faults.length, 7);
      [...errors, warning].forEach((one, i) => assert.equal(faults[i]!.finding, one));
      const [heading, ...details] = thrown.message.split("\n");
      assert.equal(heading, "lamp: nothing is drawn");
      assert.equal(details.length, faults.length);
      assert.equal(new Set(details).size, faults.length);
      details.forEach((line, i) => assert.ok(line.startsWith(`${i + 1}. lamp: width: no\\nwidth `)));
      assert.match(details[0]!, /value=0/);
      assert.match(details[1]!, /value=-1/);
      lines.push(...details);
      return true;
    },
  );
  const { error, warn } = console;
  const printed: string[] = [];
  console.error = (line: string): void => void printed.push("error " + line);
  console.warn = (line: string): void => void printed.push("warning " + line);
  try {
    reportFault(faults);
  } finally {
    Object.assign(console, { error, warn });
  }
  assert.deepEqual(printed, lines.map((line, i) => (i === 6 ? "warning " : "error ") + line));
});
