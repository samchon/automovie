import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { admitSkinConstruction } from "./admitSkinConstruction";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

test("detached ear profiles reject stale and unavailable factory revisions before lookup", (): void => {
  const context = { digest: AutoMovieGeometryPlainContentOperations.digestPlainContent };
  const prepare = (factory: string, revision: string, radius: number) => {
    const right = { factory, revision, reach: [1, radius, 1, 0.9] };
    const input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity"> = {
      construction: { accuracy: 0.0001, detail: "draw" },
      skeleton: { bones: [], centerlines: [], helpers: [] },
      parameters: { ...createHumanParameterExample(), design: { parts: { ears: { right } } } },
    };
    return { ...input, identity: humanSkinIdentity(context, input) };
  };
  const baseline = prepare("outline", "1", 1);
  const changed = prepare("outline", "1", 0.8);
  assert.ok(verifyHumanPreparation(structuredClone(baseline), context.digest));
  assert.ok(verifyHumanPreparation(changed, context.digest));
  assert.ok(!verifyHumanPreparation({ ...changed, identity: baseline.identity }, context.digest));
  for (const unavailable of [prepare("outline", "0", 1), prepare("lost", "1", 1)]) {
    assert.notEqual(unavailable.identity, baseline.identity);
    assert.ok(!verifyHumanPreparation(unavailable, context.digest));
  }
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    for (const [key, input] of [["revision", prepare("outline", "0", 1)], ["factory", prepare("lost", "1", 1)]] as const) {
      assert.ok(!AutoMovieHumanModel.verifyPreparation(input, context.digest));
      const result = compiler.model.archive("skin", input);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => error.segments),
        [["parameters", "design", "parts", "ears", "right", key]]);
    }
  } finally {
    compiler.close();
  }
});

test("registered surveys match the selected ear, factory revision and bind stations together", (): void => {
  const context = { digest: AutoMovieGeometryPlainContentOperations.digestPlainContent };
  for (const [name, ageYears] of [["smallWoman", 20], ["largeMan", 49], ["unequalWoman", 38]] as const) {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const right = { factory: "outline", revision: "1", reach: [1, 0.8, 1, 1.1] };
    const input = createRegisteredHumanSurvey({ params: {
      ...params, body: { ...params.body, ageYears }, design: { parts: { ears: { right } } },
    } });
    const verify = (value: typeof input): boolean => AutoMovieHumanModel.verifyPreparation(
      { ...value, identity: humanSkinIdentity(context, value) }, context.digest,
    );
    assert.ok(verify(input));
    assert.ok(!verify({ ...input, bind: input.bind!.slice(1) }));
    assert.ok(!verify({ ...input, parameters: { ...input.parameters, design: {
      parts: { ears: { right: { ...right, revision: "0" } } },
    } } }));
  }
});

test("skin preparation identities exclude the envelope and distinguish requested detail", (): void => {
  const context: Pick<IAutoMovieCompilerQueryContext, "digest"> = {
    digest(value: unknown): string {
      return "sha256:" + createHash("sha256").update(JSON.stringify(value)).digest("hex");
    },
  };
  const input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity"> = {
    construction: { accuracy: 0.0001, detail: "draw" },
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

test("skin preparation needs a positive finite accuracy", (): void => {
  assert.deepEqual(admitSkinConstruction({ detail: "draw", accuracy: 0.0001 }), []);
  for (const accuracy of [0, -1, NaN, Infinity])
    assert.deepEqual(
      admitSkinConstruction({ detail: "draw", accuracy }).map(({ segments }) => segments),
      [["accuracy"]],
    );
});
