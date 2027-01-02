import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { humanJawJoint } from "./humanJawJoint";
import { installHumanHeadLayout } from "./installHumanHeadLayout";
import { installHumanJawIncisors } from "./installHumanJawIncisors";

test("a rig reuses the bite only while the teeth and their lip landmarks agree", () => {
  const { params, mass } = HUMAN_TEST_PEOPLE.averageMan;
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }) {
      if (type === "execute" && (name === "human.headLayout" || name === "human.jawIncisors"))
        work.push(name);
    },
  });
  function read(parameters: IAutoMovieHumanParameters, expected: string[]) {
    work.length = 0;
    const result = compiler.model.product({
      type: "human", id: "bite", parameters, massKg: mass,
    }, { type: "rig" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.deepEqual(work, expected);
    return result;
  }
  try {
    const both = ["human.headLayout", "human.jawIncisors"];
    const first = read(params, both);
    const aged = read({ ...params, body: { ...params.body, ageYears: 40 } }, []);
    const jaw = (result: typeof first) => result.value.joints?.find(({ id }) => id === "jaw");
    assert.ok(jaw(first));
    assert.deepEqual(jaw(aged), jaw(first));
    const chest = structuredClone(params);
    chest.body.anatomy.chestDepth = 255;
    read(chest, both);
    const edited = structuredClone(params);
    edited.head.face.mouth.dentition = { occlusalCant: 5, missing: ["lower.left.centralIncisor", "lower.right.centralIncisor"] };
    const dental = read(edited, ["human.jawIncisors"]);
    assert.notDeepEqual(jaw(dental), jaw(first));
    assert.deepEqual(read(params, []), first);
  } finally {
    compiler.close();
  }
});

test("a lip builder sees dental edits and every read reports the same bite findings as a fresh jaw", () => {
  const context: IAutoMovieCompilerQueryContext = {
    digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
    size: () => assert.fail(),
    member: () => assert.fail(),
    index: () => assert.fail(),
    service: () => assert.fail(),
  };
  const work: string[] = [];
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      const held = new Map<string, ReturnType<typeof definition.execute>>();
      return (current, key) => {
        const digest = current.digest(key.input);
        const hit = held.get(digest);
        if (hit) return hit;
        work.push(definition.name);
        const result = definition.execute(current, structuredClone(key));
        held.set(digest, result);
        return result;
      };
    },
  };
  const seen: number[] = [];
  const factories: IAutoMovieHumanPartFactories = { features: {
    lips: {
      region: "lips", revision: "one",
      prepare(input: IAutoMovieHumanPartFactories.IFeatureInput<"lips">) {
        seen.push(input.identity.face.mouth.dentition!.occlusalCant!);
        return input.anatomical();
      },
    },
  } };
  const layout = installHumanHeadLayout(registry, factories)(context);
  const incisors = installHumanJawIncisors(registry)(context);
  const { bind, construction, parameters: original } = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.child);
  assert.ok(bind);
  for (const occlusalCant of [3, 5, 3]) {
    const parameters = structuredClone(original);
    parameters.design = { parts: { features: [{ region: "lips", factory: "lips", revision: "one" }] } };
    parameters.head.face.mouth.dentition = {
      set: "deciduous", occlusalCant,
      missing: ["lower.left.centralIncisor", "lower.right.centralIncisor", "lower.right.firstPremolar"],
    };
    const input: Parameters<typeof humanJawJoint>[0] = { bind, construction, parameters };
    const prepared = humanJawJoint(input, "human.rig", factories, layout, incisors);
    assert.ok(prepared.success);
    assert.ok(prepared.warnings?.some(({ reason }) => reason.includes("firstPremolar")));
    assert.deepEqual(prepared, humanJawJoint(input, "human.rig", factories));
  }
  assert.deepEqual(seen, [3, 3, 5, 5, 3, 3]);
  assert.deepEqual(work, ["human.headLayout", "human.jawIncisors", "human.headLayout", "human.jawIncisors"]);
});

test("kinematic rig mode skips headLayout and segment mass while matching jaw ROM and falling back on missing incisors", (): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE.averageMan;
  const executed: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (type === "execute") executed.push(name);
    },
  });
  try {
    const kinematic = compiler.model.product(
      { type: "human", id: "kinematic-split", parameters: params, massKg: mass },
      { type: "rig", mass: "rig" } as { readonly type: "rig" },
    );
    assert.ok(kinematic.success, kinematic.success ? "" : JSON.stringify(kinematic.errors));
    const kinematicWork: string[] = executed.splice(0);
    // Work-count guard: kinematic rig mode never runs headLayout, segments, or segmentProperties.
    assert.equal(kinematicWork.filter((name) => name === "human.headLayout").length, 0);
    assert.equal(kinematicWork.filter((name) => name === "human.segments").length, 0);
    assert.equal(kinematicWork.filter((name) => name === "human.segmentProperties").length, 0);

    // Fallback control: missing both lower central incisors requires lip contact, triggering headLayout.
    const edentulous: IAutoMovieHumanParameters = structuredClone(params);
    edentulous.head.face.mouth.dentition = {
      occlusalCant: 5,
      missing: ["lower.left.centralIncisor", "lower.right.centralIncisor"],
    };
    const kMissing = compiler.model.product(
      { type: "human", id: "kinematic-missing", parameters: edentulous, massKg: mass },
      { type: "rig", mass: "rig" } as { readonly type: "rig" },
    );
    assert.ok(kMissing.success, kMissing.success ? "" : JSON.stringify(kMissing.errors));
    const missingWork: string[] = executed.splice(0);
    assert.equal(missingWork.filter((name) => name === "human.headLayout").length, 1);

    // Positive control: full physical rig matches jaw ROM, sites, ends, landmarks and runs segments.
    const physical = compiler.model.product(
      { type: "human", id: "kinematic-split", parameters: params, massKg: mass },
      { type: "rig" },
    );
    assert.ok(physical.success, physical.success ? "" : JSON.stringify(physical.errors));
    const physicalWork: string[] = executed.splice(0);
    assert.equal(physicalWork.filter((name) => name === "human.segments").length, 1);

    const kJaw = kinematic.value.joints!.find(({ id }) => id === "jaw");
    const pJaw = physical.value.joints!.find(({ id }) => id === "jaw");
    assert.ok(kJaw && pJaw && kJaw.motion.type === "axes" && pJaw.motion.type === "axes");
    assert.deepEqual(kJaw.frame, pJaw.frame);
    assert.ok(nclose(kJaw.motion.axes[0]!.range!.most, pJaw.motion.axes[0]!.range!.most, 1e-9));
    assert.deepEqual(kinematic.value.sites, physical.value.sites);
    assert.deepEqual(kinematic.value.ends, physical.value.ends);
    assert.deepEqual(kinematic.value.landmarks, physical.value.landmarks);
    assert.equal(kinematic.value.joints!.length, physical.value.joints!.length);

    const pMissing = compiler.model.product(
      { type: "human", id: "kinematic-missing", parameters: edentulous, massKg: mass },
      { type: "rig" },
    );
    assert.ok(pMissing.success);
    assert.deepEqual(
      kMissing.value.joints!.find(({ id }) => id === "jaw"),
      pMissing.value.joints!.find(({ id }) => id === "jaw"),
    );
  } finally {
    compiler.close();
  }
});
