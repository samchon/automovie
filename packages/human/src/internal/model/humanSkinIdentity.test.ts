import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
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
