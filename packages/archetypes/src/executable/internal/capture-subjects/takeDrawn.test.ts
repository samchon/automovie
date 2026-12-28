import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeResistanceBand } from "../../../models/gym/AutoMovieArchetypeResistanceBand";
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
  create: () => AutoMovieArchetypeResistanceBand.create({ ...GYM_INPUTS.resistanceBand.loop }),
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
      reportFault({ label: "lamp", finding: finding(severity, "width") });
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
    [["band", "error", "Unprepared table."]]);
});
