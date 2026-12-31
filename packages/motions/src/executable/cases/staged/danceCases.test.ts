import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { coupleDanceCases } from "./coupleDanceCases";
import { craftCases } from "./craftCases";
import { danceCases } from "./danceCases";

useStageCompiler();

function staged(cases: readonly IStagedCase[], name: string) {
  const selected = cases.find((candidate) => candidate.name === name);
  assert.ok(selected, name);
  const { statements } = selected.stage("f-average");
  return (id: string, who = "a") => {
    const act = statements.find((one) => one.id === id);
    assert.ok(act?.type === "group", id);
    return { ...readSupports(act, who), time: secondsOf(act) };
  };
}

test("a stopped party step holds the first foot through two steps of the other", () => {
  const cases = danceCases();
  for (const [ending, last, beat] of [["finish", "beat4", 4], ["close", "closes", 3.7], ["cut", null, 3]] as const) {
    const { sites, time, beats } = staged(cases, "dance-party-stopped-" + ending)("dances");
    assert.deepEqual(sites("off beat1"), ["rightHeel", "rightToePads"]);
    assert.deepEqual(sites("mid beat2"), ["leftSole"]);
    assert.deepEqual(sites("mid beat3"), ["leftSole"]);
    assert.deepEqual(sites("beat3"), ["leftSole", "rightSole"]);
    if (last !== null) assert.deepEqual(sites("mid " + last), ["rightSole"]);
    assert.equal(beats.includes("stood"), last !== null);
    assertNear(time("end"), 0.8 + (beat - 1) * 60 / 112 + (last === null ? 0 : 0.4), ending, 1e-12);
  }
});

test("salsa partners exchange support across silent beats and close on the same heading", () => {
  const dance = staged(coupleDanceCases(), "dance-salsa-stopped-close");
  for (const [who, first, second] of [["a", "left", "right"], ["b", "right", "left"]] as const) {
    const { beats, sites, time, way } = dance(who + " dances", who);
    assert.equal(beats.includes("beat4"), false);
    assert.deepEqual(sites("mid beat1"), [second + "Heel", second + "ToePads"]);
    assert.deepEqual(sites("mid beat3"), [second + "Sole"]);
    assert.deepEqual(sites("mid beat5"), [first + "Sole"]);
    assert.deepEqual(sites("mid beat12"), [first + "Sole"]);
    assertNear(time("beat5") - time("beat3"), 120 / 170, "the pause lasts two beats", 1e-12);
    assertNear(time("stood") - time("beat12"), 0.4, "settle", 1e-12);
    const root = findStatement(way, "rootAt30", "goal");
    assert.equal(root.aim.type, "frame");
    const turn = root.aim.hold?.turnY;
    assert.ok(turn?.type === "held");
    assert.equal(numberOf(turn.value), 135);
  }
});

test("the painter changes the leading foot on return while the sawyer keeps the left foot planted", () => {
  const cases = craftCases();
  const paint = staged(cases, "craft-paint-at-easel")("backs");
  assert.deepEqual(paint.sites("mid back"), ["leftHeel", "leftToePads"]);
  assert.deepEqual(paint.sites("mid backed"), ["rightSole"]);
  assert.deepEqual(paint.sites("mid returns"), ["rightSole"]);
  assert.deepEqual(paint.sites("mid returned"), ["leftSole"]);
  assertNear(paint.time("returned"), 3.4, "return", 1e-12);
  const saw = staged(cases, "craft-saw-plank")("dances");
  for (const beat of ["mid back", "mid home"])
    assert.deepEqual(saw.sites(beat), ["leftHeel", "leftToePads"]);
  assert.deepEqual(saw.sites("stood"), ["leftHeel", "leftToePads", "rightSole"]);
});
