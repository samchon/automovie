import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeResistanceBand } from "../../../templates/gym/AutoMovieArchetypeResistanceBand";
import { archetypeFamilyCompiler } from "../../cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../cases/internal/GYM_INPUTS";
import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";
import { captureArchetypeCase } from "./captureArchetypeCase";
import { reportFault } from "./reportFault";
import { takeDrawn } from "./takeDrawn";

const finding = (severity: "error" | "warning", path: string): IAutoMovieArchetypeError => ({
  domain: "archetype", kind: "parameter", severity, archetype: "test", axis: path, path,
  value: 0, expected: "a size", reason: `no ${path}`, fix: "State it.", feasible: null,
});

const band = {
  create: () => AutoMovieArchetypeResistanceBand.part({ ...GYM_INPUTS.resistanceBand.loop }),
  state: { stretch: 0.3 },
};

test("a drawn value keeps its typed errors and warnings in order and each of them once", () => {
  const [width, look, depth] = [finding("error", "width"), finding("warning", "look"), finding("warning", "depth")];
  const faults: IArchetypeCaptureFault[] = [];
  assert.equal(takeDrawn("lamp", { success: false, value: "body", errors: [width], warnings: [look] }, faults), "body");
  // A later step tells what an earlier one told, and one more.
  assert.equal(takeDrawn("lamp", { success: true, value: "scene", warnings: [{ ...look }, depth] }, faults), "scene");
  assert.deepEqual(faults, [width, look, depth].map((one) => ({ label: "lamp", finding: one })));
  assert.equal(faults[0]!.finding, width);
});

test("nothing to draw throws with every finding told so far", () => {
  const [look, width] = [finding("warning", "look"), finding("error", "width")];
  const faults: IArchetypeCaptureFault[] = [];
  takeDrawn("lamp", { success: true, value: "body", warnings: [look] }, faults);
  assert.throws(
    () => takeDrawn("lamp", { success: false, value: null, errors: [width] }, faults),
    (error: Error) => {
      assert.equal(error.message, "lamp: nothing is drawn\nlamp: look: no look\nlamp: width: no width");
      assert.deepEqual(error.cause, [look, width].map((one) => ({ label: "lamp", finding: one })));
      return true;
    },
  );
});

test("a finding reaches the console by its own severity", () => {
  const { error, warn } = console;
  const lines: string[] = [];
  console.error = (text: string): void => void lines.push(`error ${text}`);
  console.warn = (text: string): void => void lines.push(`warning ${text}`);
  try {
    for (const severity of ["warning", "error"] as const)
      reportFault([{ label: "lamp", finding: finding(severity, "width") }]);
  } finally {
    Object.assign(console, { error, warn });
  }
  assert.deepEqual(lines, ["warning lamp: width: no width", "error lamp: width: no width"]);
});

test("a model whose pose is not to be had is drawn at rest with the reason", () => {
  const { model } = archetypeFamilyCompiler;
  // The reader is prepared for no table, so the compiler itself refuses the pose.
  const unposed = new Proxy(model, {
    get: (target, key): unknown => {
      if (key === "prepare")
        return (source: Parameters<AutoMovieCompilerModel["prepare"]>[0]) => target.prepare(source, { tables: [], sites: [] });
      const member: unknown = Reflect.get(target, key);
      return typeof member === "function" ? member.bind(target) : member;
    },
  });
  const posed = captureArchetypeCase("band", band)(model);
  const rest = captureArchetypeCase("band", { create: band.create })(model);
  const kept = captureArchetypeCase("band", band)(unposed);
  assert.ok(posed.members[0]!.pose);
  assert.deepEqual(kept.members, rest.members);
  assert.equal(kept.members[0]!.pose, undefined);
  const told = kept.faults.filter((fault) => !rest.faults.some((one) => one.finding.path === fault.finding.path));
  assert.deepEqual(told.map(({ label, finding: { severity, reason } }) => [label, severity, reason]),
    [["band", "error", "This projection was not prepared."]]);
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
  const faults: IArchetypeCaptureFault[] = [];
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
