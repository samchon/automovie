import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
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
