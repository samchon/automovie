import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanParts,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { humanJawJoint } from "./humanJawJoint";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import { installHumanHeadLayout } from "./installHumanHeadLayout";
import { layHumanHeadLayout } from "./layHumanHeadLayout";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

const context: IAutoMovieCompilerQueryContext = {
  digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
  size: () => assert.fail(),
  member: () => assert.fail(),
  index: () => assert.fail(),
  service: () => assert.fail(),
};

test("human.headLayout lays trunk and head once across humanJawJoint and sketchHumanSkin", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation =
    createRegisteredHumanSurvey({ params: HUMAN_TEST_PEOPLE.averageMan.params });
  assert.ok(survey.bind !== undefined);
  const prepared = { ...survey, bind: survey.bind };
  const jointsRead = readHumanSkinJoints(prepared.bind, "human.test");
  assert.ok(jointsRead.success);
  const joints = jointsRead.value;
  const measures = humanBodyAnatomyResolve(prepared.parameters);
  const head = humanHeadAnatomyResolve(prepared.parameters, measures);

  // Verify opaque query registration and single execution across jaw + skin.
  const events: string[] = [];
  let registeredOpaque: boolean | undefined;
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      if (definition.name === "human.headLayout") registeredOpaque = definition.opaque;
      const memo: Map<string, ReturnType<typeof definition.execute>> = new Map();
      return (current, key) => {
        const digest: string = current.digest(key.input);
        const hit = memo.get(digest);
        if (hit !== undefined) {
          events.push("reuse");
          return definition.opaque ? hit : structuredClone(hit);
        }
        events.push("execute");
        const result = definition.execute(current, structuredClone(key));
        memo.set(digest, result);
        return definition.opaque ? result : structuredClone(result);
      };
    },
  };
  const headLayout = installHumanHeadLayout(registry);
  const read: IHumanHeadLayout.Read = headLayout(context);
  const jawShared = humanJawJoint(prepared, "human.rig", undefined, read);
  const skinShared = sketchHumanSkin(
    joints,
    measures,
    head,
    undefined,
    undefined,
    prepared.parameters.design?.parts,
    undefined,
    prepared.construction.accuracy,
    undefined,
    read,
  );
  assert.equal(registeredOpaque, true);
  assert.deepEqual(events, ["execute", "reuse"]);
  assert.ok(jawShared.success);

  // Positive control: direct uncached calls lay trunk and head separately (2 executions) and match identically.
  let directLayouts: number = 0;
  const uncachedRead: IHumanHeadLayout.Read = (input) => {
    ++directLayouts;
    return layHumanHeadLayout(input);
  };
  const jawDirect = humanJawJoint(prepared, "human.rig", undefined, uncachedRead);
  const skinDirect = sketchHumanSkin(
    joints,
    measures,
    head,
    undefined,
    undefined,
    prepared.parameters.design?.parts,
    undefined,
    prepared.construction.accuracy,
    undefined,
    uncachedRead,
  );
  assert.equal(directLayouts, 2);
  assert.deepEqual(jawShared, jawDirect);
  assert.deepEqual(skinShared.notes, skinDirect.notes);
  assert.deepEqual(
    {
      breadth: skinShared.face.mouth.breadth,
      half: skinShared.face.mouth.half,
      lap: skinShared.face.mouth.lap,
      under: skinShared.face.mouth.under,
      cut: skinShared.face.mouth.slit.cut,
      open: skinShared.face.mouth.slit.open,
    },
    {
      breadth: skinDirect.face.mouth.breadth,
      half: skinDirect.face.mouth.half,
      lap: skinDirect.face.mouth.lap,
      under: skinDirect.face.mouth.under,
      cut: skinDirect.face.mouth.slit.cut,
      open: skinDirect.face.mouth.slit.open,
    },
  );
  assert.deepEqual(skinShared.sketches.head, skinDirect.sketches.head);
  assert.deepEqual(skinShared.sketches.trunk, skinDirect.sketches.trunk);

  // Verify the live AutoMovieCompiler wires human.headLayout into human.rig via human.jaw.
  const compilerEvents: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (name === "human.headLayout" && (type === "execute" || type === "reuse"))
        compilerEvents.push(type);
    },
  });
  try {
    const result = compiler.model.product(
      {
        type: "human",
        id: "shared-head-layout",
        parameters: HUMAN_TEST_PEOPLE.averageMan.params,
        massKg: 78,
        prior: { type: "mass", massKg: 78, ageYears: 34 },
      },
      { type: "rig" },
    );
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  } finally {
    compiler.close();
  }
  assert.deepEqual(compilerEvents, ["execute"]);
});

test.each([[16, "skin"], [32, "jaw"]] as const)(
  "feature findings stay local across %i jaw requests with the %s first",
  (count, first) => {
    const params = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
    // With no lower edge the jaw reads the lips, but never the lids
    // or the lining. A carried warning would have no jaw address.
    params.head.face.mouth.dentition = {
      occlusalCant: 5, missing: ["lower.left.centralIncisor", "lower.right.centralIncisor"],
    };
    const survey = createRegisteredHumanSurvey({ params });
    assert.ok(survey.bind);
    const bind = survey.bind;
    const stations = readHumanSkinJoints(bind, "human.test");
    assert.ok(stations.success);
    const joints = stations.value;
    const measures = humanBodyAnatomyResolve(survey.parameters);
    const head = humanHeadAnatomyResolve(survey.parameters, measures);
    const contract = "one report per requested feature";
    const calls: string[] = [];
    const measured = <K extends "brow" | "lids" | "lips" | "socket" | "tongue" | "mouth">(
      input: IAutoMovieHumanPartFactories.IFeatureInput<K>,
    ): IAutoMovieHumanPartFactories.IFeatureParts[K] => {
      const detail = input.selection.region;
      calls.push(detail);
      input.report({ node: "factory", contract, detail });
      return input.anatomical();
    };
    const factories: IAutoMovieHumanPartFactories = { features: {
      brow: { region: "brow", revision: "one", prepare: measured },
      lids: { region: "lids", revision: "one", prepare: measured },
      lips: { region: "lips", revision: "one", prepare: measured },
      socket: { region: "socket", revision: "one", prepare: measured },
      tongue: { region: "tongue", revision: "one", prepare: measured },
      mouth: { region: "mouth", revision: "one", prepare: measured },
      rejected: {
        region: "lids", revision: "two",
        prepare(input: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
          return { ...measured(input), under: 0 };
        },
      },
    } };
    const choices: IAutoMovieHumanParts.IFeature[] = [
      { region: "brow", factory: "brow", revision: "one" },
      { region: "lids", side: "right", factory: "lids", revision: "one" },
      { region: "lips", factory: "lips", revision: "one" },
      { region: "socket", side: "right", factory: "socket", revision: "one" },
      { region: "tongue", factory: "tongue", revision: "one" },
      { region: "mouth", factory: "mouth", revision: "one" },
    ];
    const layouts = new Map<string, IHumanHeadLayout>();
    const read: IHumanHeadLayout.Read = (input) => {
      const key = context.digest(input);
      const found = layouts.get(key);
      if (found) return found;
      const layout = layHumanHeadLayout(input, factories);
      if (first === "jaw") Object.freeze(layout.featureNotes);
      layouts.set(key, layout);
      return layout;
    };
    const jaw = () => {
      const result = humanJawJoint({
        bind, construction: survey.construction,
        parameters: { ...survey.parameters, design: { parts: { features: choices } } },
      }, "human.test", factories, read);
      assert.ok(result.success);
      return (result.warnings ?? []).filter((note) => note.expected === contract)
        .map(({ reason, segments }) => [reason, segments]);
    };
    const reports = (notes: readonly IAutoMovieConstructionDiagnostic[]) =>
      notes.filter((note) => note.contract === contract).map(({ node }) => node);
    const skin = (features: IAutoMovieHumanParts.IFeature[]) => {
      const drawn = sketchHumanSkin(joints, measures, head, undefined, undefined,
        { features }, factories, survey.construction.accuracy, undefined, read);
      const oral: IAutoMovieConstructionDiagnostic[] = [];
      const before = reports(drawn.notes);
      registerHumanSkinFace(drawn.face, joints, "male", survey.construction.accuracy,
        head.face.mouth.dentition, oral, drawn.features);
      return {
        before, after: reports(drawn.notes), oral: reports(oral),
        rejected: drawn.notes.filter(({ contract }) => contract === "compatible facial joins").map(({ node }) => node),
        right: drawn.sketches["lids.right"]!.rows,
      };
    };
    const early = first === "jaw" ? jaw() : undefined;
    const initial = skin(choices);
    const edited = skin(choices.map((choice) => choice.region === "lids"
      ? { ...choice, factory: "rejected", revision: "two" }
      : choice));
    const restored = skin(choices);
    const reads = Array.from({ length: count }, () => jaw());
    // Expected consumers and indices come directly from the declarations.
    const face = ["brow", "lids.right", "lips", "socket.right"];
    const expected = { before: face, after: face, oral: ["tongue", "mouth"], rejected: [] };
    const { right, ...summary } = initial;
    assert.deepEqual(summary, expected);
    assert.deepEqual(edited, { ...expected, rejected: ["lids.right"], right });
    assert.deepEqual(restored, initial);
    const address = ["parameters", "design", "parts", "features"];
    const wanted = [["brow", [...address, 0]], ["lips", [...address, 2]]];
    if (early) assert.deepEqual(early, wanted);
    for (const notes of reads) assert.deepEqual(notes, wanted);
    assert.deepEqual([...layouts.values()].map(({ featureNotes }) => reports(featureNotes)), [["brow"], ["brow"]]);
    assert.equal(calls.filter((name) => name === "brow").length, 2);
    assert.equal(calls.filter((name) => name === "lips").length, count + 3 + (early ? 1 : 0));
    for (const name of ["lids", "socket", "tongue", "mouth"])
      assert.equal(calls.filter((entry) => entry === name).length, 3);
  },
);
