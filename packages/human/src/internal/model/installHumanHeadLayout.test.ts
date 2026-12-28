import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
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
