import type { IAutoMovieResolvedStaging, IAutoMovieRig, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkLoads } from "../phase-cut/checkLoads";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { approachOf } from "./approachOf";

/** A hinge takes hold of a line. Its approach, load and position on the line have separate clocks. */
function attach(moving: boolean, separate: boolean = false): IAutoMovieResolvedStaging {
  const spool: IAutoMovieRig = {
    ...createBlockRig({ id: "hub", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
    loose: [{
      type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2,
      stretch: null, bend: 0, twist: 0, rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0),
      fixed: [{ link: "hubBody", points: Uint32Array.of(0) }],
    }],
    sites: [{
      id: "tip", material: "surface", surface: { type: "point" },
      on: { type: "loose", id: "line", points: [{ index: 2, weight: 1 }] },
    }],
  };
  const hold: IAutoMovieStagingRelation = {
    type: "relation", id: "take", meet: "frames", during: spanOf(atMoment("meet"), atMoment("end")),
    a: onBody("hinge", "pinLink"), b: onBody("spool", "tip"),
    begin: {
      over: 0,
      approach: {
        from: atMoment("start"),
        own: [{
          coordinate: { body: "hinge", of: "pin", axis: "turn" }, from: atMoment("turn"),
          beside: [{ from: atMoment("out"), to: atMoment("back"), change: 5 }],
        }],
      },
    },
    lead: { keys: [{ at: atMoment("meet"), value: 0.5 }, { at: atMoment("end"), value: 1 }] },
    load: { type: "share", share: { keys: [
      { at: atMoment(separate ? "light" : "meet"), value: 0.125 },
      { at: atMoment(separate ? "heavy" : "full"), value: 0.875 },
    ] } },
    cord: { at: moving ? { keys: [
      { at: atMoment(separate ? "far" : "full"), value: 1 },
      { at: atMoment(separate ? "near" : "end"), value: 0.5 },
    ] } : 1 },
  };
  const result = readDeclaration({
    passes: bindPasses(),
    rig: () => assert.fail("Both rigs are inline."),
    staging: {
      ...TRIAL_SETTING, id: "take-up", end: atMoment("end"),
      bodies: [placeBody("hinge", createRowRig("hinge", ["pin"]), {}, true), placeBody("spool", spool)],
      statements: [
        momentAt("start", 0), momentAt("turn", 0.5), momentAt("out", 1), momentAt("back", 1.5),
        momentAt("meet", 2), momentAt("full", 4), momentAt("end", 6),
        ...(separate ? [momentAt("light", 2.5), momentAt("heavy", 3.5), momentAt("far", 4.5), momentAt("near", 5.5)] : []),
        hold,
        {
          type: "relation", id: "brace", meet: "frames", a: TRIAL_WORLD, b: onBody("spool"),
          during: spanOf(atMoment("meet"), atMoment("full")), load: { type: "share", share: 0.375 },
        },
      ],
    },
  });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value.staging;
}

for (const moving of [false, true]) {
  const label: string = moving ? "moving" : "fixed";
  for (const present of ["load", "cord"] as const)
    test(`a ${label} grip keeps the ${present} keys separate when the other moments never come`, (): void => {
      const staging = attach(moving, true);
      const take: number = staging.statements.findIndex(({ statement }) => statement.id === "take");
      const brace: number = staging.statements.findIndex(({ statement }) => statement.id === "brace");
      const { from, to } = staging.statements[brace]!;
      const absent: readonly string[] = present === "load" ? ["far", "near"] : ["light", "heavy"];
      const seconds = Float64Array.from(staging.moments, ({ statement, second }) =>
        absent.includes(statement?.path.at(-1) ?? "") ? NaN : second ?? NaN,
      );
      const findings = checkLoads(staging, [
        { from, to, interval: { start: 2, end: 4 }, relations: Int32Array.of(take, brace) },
      ], seconds);
      assert.deepEqual(findings.map(({ kind }) => kind), [present === "load" ? "conflict" : "missing"]);
    });

  test(`the approach to a ${label} grip keeps all its named moments`, (): void => {
    const staging = attach(moving);
    const hold = staging.statements.find(({ statement }) => statement.id === "take")!;
    const approach = approachOf(hold)!;
    const own = approach.own[0]!;
    const beside = own.beside[0]!;
    const names = [approach.from!, own.from!, beside.from, beside.to].map(
      (index) => staging.moments[index]!.statement?.path,
    );
    assert.deepEqual(names, [["start"], ["turn"], ["out"], ["back"]]);
  });

  test(`a ${label} grip reports excess load before its position on the line changes`, (): void => {
    const staging = attach(moving);
    const take: number = staging.statements.findIndex(({ statement }) => statement.id === "take");
    const brace: number = staging.statements.findIndex(({ statement }) => statement.id === "brace");
    const { from, to } = staging.statements[brace]!;
    const findings = checkLoads(staging, [
      { from, to, interval: { start: 2, end: 4 }, relations: Int32Array.of(take, brace) },
    ], Float64Array.from(staging.moments, ({ second }) => second ?? NaN));
    assert.deepEqual(findings.map(({ kind }) => kind), ["conflict"]);
    // At 4 s the shares are exactly 7/8 and 3/8.
    assert.ok(Math.abs(Number(findings[0]!.value) - 1.25) <= Number.EPSILON);
  });
}
