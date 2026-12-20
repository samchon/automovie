import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { admitHumanJawIdentity } from "./admitHumanJawIdentity";
import { admitSkinConstruction } from "./admitSkinConstruction";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

test("skin preparation identities exclude the envelope and distinguish requested detail", (): void => {
  const context: Pick<IAutoMovieCompilerQueryContext, "digest"> = {
    digest(value: unknown): string {
      return "sha256:" + createHash("sha256").update(JSON.stringify(value)).digest("hex");
    },
  };
  const input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity"> = {
    construction: { chord: 0.001, piecesChord: 0.001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  };
  const identity: string = humanSkinIdentity(context, input);
  const envelope: IAutoMovieModelProducts.ISkinPreparation = { identity, ...input };
  assert.match(identity, /^sha256:[0-9a-f]{64}$/u);
  assert.ok(verifyHumanPreparation(envelope, context.digest));
  assert.equal(verifyHumanPreparation({ ...envelope, identity: identity.slice(7) }, context.digest), false);
  assert.equal(humanSkinIdentity(context, structuredClone(envelope)), identity);
  assert.notEqual(humanSkinIdentity(context, { ...input, bind: [] }), identity);
  assert.notEqual(humanSkinIdentity(context, {
    ...input, construction: { ...input.construction, detail: "contact" },
  }), identity);
});

test("skin preparation locates independent chord, station, phase and mouth errors", (): void => {
  const errors: ReturnType<typeof admitSkinConstruction> = admitSkinConstruction({
    chord: 0.001, piecesChord: 0.002, detail: "draw", chords: { trunk: 0 },
    grid: { back: { windows: [{ start: 1, end: 0, stationChord: 0.01 }] } },
    eyeGrid: { globe: { phases: 13 } },
    mouth: { chord: 0.001, collarColumns: 11, tongueGrid: { minStationStep: 0.1, maxStationStep: 0.05 } },
  });
  assert.deepEqual(errors.map((error) => error.segments), [
    ["chords", "trunk"], ["grid", "back", "windows", 0], ["eyeGrid", "globe", "phases"],
    ["mouth", "collarColumns"], ["mouth", "tongueGrid", "maxStationStep"],
  ]);
});

test("only conic bodies take sampling controls and both constructions need a piece tolerance", (): void => {
  const input = { detail: "draw", piecesChord: 0.001 } as const;
  const cage = { ...input, construction: "cage" } as const;
  assert.deepEqual(admitSkinConstruction(cage), []);
  assert.deepEqual(admitSkinConstruction({ ...input, chord: 0.001 }), []);
  for (const conic of [input, { ...input, construction: "conic" } as const]) {
    assert.deepEqual(admitSkinConstruction(conic).map(({ segments }) => segments), [["chord"]]);
    for (const chord of [0, -1, NaN, Infinity])
      assert.deepEqual(admitSkinConstruction({ ...conic, chord }).map(({ segments }) => segments), [["chord"]]);
  }
  assert.deepEqual(admitSkinConstruction({
    ...cage, chord: 0.001, grid: { trunk: { phases: 12 } }, chords: { trunk: 0.002 }, piecesChord: 0,
  }).map(({ segments }) => segments), [["chord"], ["grid", "trunk"], ["chords", "trunk"], ["piecesChord"]]);
  assert.deepEqual(admitSkinConstruction({ ...cage, grid: {}, chords: {} }).map(({ segments }) => segments),
    [["grid"], ["chords"]]);
});

test("a skin cannot borrow another head's opening or lateral limit", (): void => {
  const jaw: Parameters<typeof admitHumanJawIdentity>[1] = {
    type: "central-edge-ruler-v2", head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
    leftCondyle: [0, 1540, -45], rightCondyle: [0, 1540, 45], occlusalForward: [1, 0, 0],
    opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
  };
  assert.deepEqual(admitHumanJawIdentity(jaw.head, jaw), []);
  assert.equal(admitHumanJawIdentity({ mouthOpening: 50, mandibularLaterotrusion: 10 }, jaw).length, 2);
  assert.equal(admitHumanJawIdentity(jaw.head, { ...jaw, opening: { ...jaw.opening, separation: 47 } }).length, 1);
});
