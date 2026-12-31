import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../index";
import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { admitSkinConstruction } from "./admitSkinConstruction";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

test("supplied factories keep their revisions across shared admission, projection and replay", (): void => {
  const shared = AutoMovieCompiler.createSharedStore({ version: "design" });
  const prior = { type: "mass", ageYears: 34, massKg: 68 } as const;
  const right = { factory: "studio", revision: "one" };
  const left = { factory: "outline", revision: "1", reach: [1, 0.9, 1, 1] };
  const design = {
    parts: { ears: { left, right } },
    targets: [{ name: "eyeOpening", side: "left", mm: 12 }],
  } as const;
  const implementation: IAutoMovieHumanPartFactories.IEar = {
    revision: "one", outline: false,
    prepare: () => assert.fail("A parameter read cannot request a surface."),
  };
  try {
    for (const [sex, stature] of [["female", 1540], ["male", 1860]] as const) {
      const person = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } });
      const parameters = { ...person.parameters, design };
      const human = { type: "human", id: "actor", parameters, prior } as const;
      const skin = { type: "skin", id: "drawing", detail: "draw", human } as const;
      const runs: string[] = [];
      let saved: IAutoMovieModelProducts.ISkinPreparation | undefined;
      for (const revision of [undefined, "one", "two", "one", undefined]) {
        const factories = revision ? { ears: { studio: { ...implementation, revision } } } : undefined;
        const compiler = new AutoMovieCompiler({
          shared, modelFactories: { human: factories },
          observe: (event) => {
            if (event.name === "human.admittedParameters") runs.push(event.type);
          },
        });
        try {
          const prepared = compiler.model.product(skin, { type: "skinPreparation" });
          if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
          const skeleton = compiler.model.product(human, { type: "skeleton" });
          assert.deepEqual(skeleton.value, prepared.value.skeleton);
          // Check both replayed installations, including the unavailable factory's warnings.
          if (saved && revision !== "two") {
            const fresh = new AutoMovieCompiler({ modelFactories: { human: factories } });
            try {
              assert.deepEqual(prepared, fresh.model.product(skin, { type: "skinPreparation" }));
            } finally {
              fresh.close();
            }
          }
          const chosen = prepared.value.parameters.design?.parts?.ears;
          assert.deepEqual(chosen?.left, left);
          const admitted = AutoMovieHumanParameters.resolve(parameters, prior, factories);
          if (revision === "one") {
            assert.ok(admitted.success);
            assert.deepEqual(chosen?.right, right);
            assert.deepEqual(admitted.value.parameters.design?.parts, design.parts);
            const { author, estimate } = admitted.value;
            assert.deepEqual(AutoMovieHumanParameters.decode(author.identity, "auto", factories).value, author);
            assert.deepEqual(AutoMovieHumanParameters.replay(author.identity, estimate.identity, factories).value, admitted.value);
            assert.ok(!AutoMovieHumanParameters.restore(author.identity).success);
            const copy = structuredClone(prepared.value);
            assert.ok(AutoMovieHumanModel.verifyPreparation(copy, AutoMovieCompiler.digest, factories));
            if (saved) assert.deepEqual(copy, saved);
            saved = copy;
          } else {
            const field = revision ? "revision" : "factory";
            assert.ok(!admitted.success);
            assert.deepEqual(admitted.errors.map((entry) => entry.path), ["$.design.parts.ears.right." + field]);
            assert.equal(chosen?.right, undefined);
            assert.deepEqual(prepared.warnings?.filter((w) => w.segments.includes("ears")).map((w) => w.segments.slice(-2)),
              [["right", field]]);
            if (saved) {
              assert.ok(!AutoMovieHumanModel.verifyPreparation(saved, AutoMovieCompiler.digest, factories));
              const result = compiler.model.archive("skin", saved);
              assert.ok(!result.success);
              assert.deepEqual(result.errors.map((e) => e.segments.slice(-2)), [["right", field]]);
            }
          }
        } finally {
          compiler.close();
        }
      }
      assert.equal(runs.filter((kind) => kind === "service").length, 5);
      assert.deepEqual(runs.filter((kind) => kind === "execute" || kind === "reuse"),
        ["execute", "execute", "execute", "reuse", "reuse"]);
    }
  } finally {
    shared.close();
  }
});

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
  for (const accuracy of [0, -1])
    assert.deepEqual(
      admitSkinConstruction({ detail: "draw", accuracy }).map(({ segments }) => segments),
      [["accuracy"]],
    );
});
