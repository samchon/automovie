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
    construction: { piecesChord: 0.001, detail: "draw" },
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

test("skin preparation needs a positive finite piece tolerance", (): void => {
  assert.deepEqual(admitSkinConstruction({ detail: "draw", piecesChord: 0.001 }), []);
  for (const piecesChord of [0, -1, NaN, Infinity])
    assert.deepEqual(
      admitSkinConstruction({ detail: "draw", piecesChord }).map(({ segments }) => segments),
      [["piecesChord"]],
    );
});

test("a skin cannot borrow another head's opening or lateral limit", (): void => {
  const jaw: Parameters<typeof admitHumanJawIdentity>[1] = {
    type: "central-edge-ruler-v2", head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
    leftCondyle: [0, 1540, -45], rightCondyle: [0, 1540, 45], occlusalForward: [1, 0, 0],
    opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
  };
  assert.deepEqual(admitHumanJawIdentity(jaw.head, jaw), []);
  const borrowed = admitHumanJawIdentity({ mouthOpening: 50, mandibularLaterotrusion: 10 }, jaw);
  assert.deepEqual(borrowed.map(({ severity }) => severity), ["warning", "warning"]);
  assert.equal(admitHumanJawIdentity(jaw.head, { ...jaw, opening: { ...jaw.opening, separation: 47 } }).length, 1);
});
