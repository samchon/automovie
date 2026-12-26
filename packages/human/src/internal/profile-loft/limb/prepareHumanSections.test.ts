import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanModel, AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../../index";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_SECTION_PARTS } from "./HUMAN_SECTION_PARTS";
import { prepareHumanSections } from "./prepareHumanSections";

const REGIONS = [
  "neck", "chest", "trunk", "pelvis", "upperArm", "lowerArm", "upperLeg", "lowerLeg",
  "palm", "thumb", "index", "middle", "ring", "pinky", "foot", "bigtoe", "indextoe",
  "middletoe", "ringtoe", "littletoe",
] as const;

for (const person of ["smallWoman", "largeMan"] as const)
  for (const [joint, digit, owner, shared] of [
    ["lowerArm", "pinky", "arm", "leg"],
    ["lowerLeg", "bigtoe", "leg", "arm"],
  ] as const)
    test(`a right ${joint} and ${digit} share the unchanged ${shared} drawing on ${person}`, () => {
      const { params } = HUMAN_TEST_PEOPLE[person];
      const measures = humanBodyAnatomyResolve(params);
      const joints = humanCanonicalJointsOf(params);
      const head = humanHeadAnatomyResolve(params, measures);
      const reference = shared === "leg" ? HUMAN_LEG_FORM : HUMAN_ARM_FORM;
      let reads = 0;
      const forms = { [shared]: {
        ...reference,
        get stations() {
          ++reads;
          return reference.stations;
        },
      } };
      const baseline = sketchHumanSkin(joints, measures, head, undefined, forms);
      const single = reads;
      assert.ok(single > 0);
      reads = 0;
      const sections = [joint, digit].map((region) =>
        ({ region, side: "right", factory: "studio", revision: "a" }) as const);
      const calls: string[] = [];
      const { sketches } = sketchHumanSkin(joints, measures, head, undefined, forms, { sections }, {
        sections: { studio: {
          revision: "a",
          prepare({ selection, side, stations }) {
            calls.push(selection.region + "." + side);
            return { stations: stations.map((row) => ({ ...row, front: row.front + 0.0125 })) };
          },
        } },
      });
      assert.deepEqual(calls, [joint + ".right", digit + ".right"]);
      for (const name of [owner, digit, digit + "Nail"]) {
        assert.ok(sketches[name] && sketches[name + ".right"]);
        assert.notDeepEqual(sketches[name]!.rows, sketches[name + ".right"]!.rows);
      }
      assert.ok(sketches[shared]);
      assert.equal(reads, single);
      assert.deepEqual(sketches[shared], baseline.sketches[shared]);
      assert.equal(sketches[shared + ".right"], sketches[shared]);
    });

test.each(["smallWoman", "largeMan"] as const)("section builders compose independent drawings once on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const calls: string[] = [];
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const studio: IAutoMovieHumanPartFactories.ISections = {
    revision: "a",
    prepare({ selection, stations, side, accuracyMm, joints: frame, measurements }) {
      assert.equal(measurements, measures);
      assert.equal(frame, joints);
      assert.equal(accuracyMm, 0.25);
      assert.ok(stations.length > 0);
      calls.push(selection.region + "." + side);
      return { stations: stations.map((row) => ({ ...row, ratio: row.ratio * selection.profile![0]! })) };
    },
  };
  const sections = REGIONS.map((region) => ({
    region, factory: "studio", revision: "a", profile: [1.1],
    ...(HUMAN_SECTION_PARTS[region] !== "trunk" && { side: "right" as const }),
  }));
  const factories = { sections: { studio } };
  const admit = AutoMovieHumanParameters.admit({ ...params, design: { parts: { sections } } }, factories);
  assert.ok(admit.success);
  const replay = AutoMovieHumanParameters.restore(admit.value.identity, factories);
  assert.ok(replay.success);
  assert.deepEqual(replay.value.parameters.design?.parts?.sections, sections);
  assert.deepEqual(calls, []);
  const draw = (rows: readonly IAutoMovieHumanParts.ISection[]) =>
    prepareHumanSections(joints, measures, undefined, rows, factories, 0.25, notes);
  const combined = draw(sections);
  assert.equal(new Set(calls).size, REGIONS.length);
  assert.equal(calls.length, REGIONS.length);
  assert.deepEqual(Object.keys(combined.left), ["trunk"]);
  assert.equal(combined.right?.trunk, combined.left.trunk);
  for (const choice of sections) {
    const owner = HUMAN_SECTION_PARTS[choice.region];
    const isolated = draw([choice]);
    const side = isolated.right ?? isolated.left;
    assert.deepEqual(Object.keys(side), [owner]);
    if (owner === "fingers" || owner === "toes")
      assert.deepEqual(side[owner]![choice.region], combined.right![owner]![choice.region]);
    else {
      const all = combined.right![owner]!.stations;
      assert.ok(side[owner]!.stations.some((row, i) => row.ratio === all[i]!.ratio));
      assert.deepEqual(side[owner]!.stations.map((row) => row.place), all.map((row) => row.place));
    }
  }
  const paired = draw([{ ...sections.at(-1)!, side: undefined }]);
  assert.deepEqual(paired.left, paired.right);
  assert.deepEqual(calls.slice(-2), ["littletoe.left", "littletoe.right"]);
  assert.deepEqual([...notes], []);
  const broken = prepareHumanSections(joints, measures, undefined, [sections[0]!], {
    sections: { studio: { ...studio, prepare: ({ stations }) => ({ stations: stations.slice(1) }) } },
  }, 0.25, notes);
  assert.deepEqual(broken, { left: {} });
  assert.deepEqual(notes.map((note) => note.contract), ["ordered section joins"]);
});

test("registered sections enforce revisions before shared reads and detached lookup", () => {
  const shared = AutoMovieCompiler.createSharedStore({ version: "sections" });
  const choice = { region: "lowerArm", side: "right", factory: "studio", revision: "a" } as const;
  const parameters = { ...HUMAN_TEST_PEOPLE.smallWoman.params, design: { parts: { sections: [choice] } } };
  const studio: IAutoMovieHumanPartFactories.ISections = {
    revision: "a", prepare: () => assert.fail("Admission cannot build a surface."),
  };
  const factories = { sections: { studio } };
  const compiler = new AutoMovieCompiler({ shared, modelFactories: { human: factories } });
  const input = {
    type: "skin", id: "body", detail: "draw", human: { type: "human", id: "actor", parameters },
  } as const;
  try {
    const prepared = compiler.model.product(input, { type: "skinPreparation" });
    assert.ok(prepared.success);
    assert.deepEqual(prepared.value.parameters.design?.parts, parameters.design.parts);
    assert.ok(AutoMovieHumanModel.verifyPreparation(prepared.value, AutoMovieCompiler.digest, factories));
    for (const revision of [undefined, "b"]) {
      const other = revision ? { sections: { studio: { ...studio, revision } } } : undefined;
      const second = new AutoMovieCompiler({ shared, modelFactories: { human: other } });
      try {
        const read = second.model.product(input, { type: "skinPreparation" });
        assert.ok(read.success);
        assert.equal(read.value.parameters.design?.parts, undefined);
        assert.notEqual(read.value.identity, prepared.value.identity);
        assert.deepEqual(read.value.bind, prepared.value.bind);
        assert.ok(!AutoMovieHumanModel.verifyPreparation(prepared.value, AutoMovieCompiler.digest, other));
        const result: ReturnType<typeof second.model.archive<"skin">> = second.model.archive("skin", prepared.value);
        assert.ok(!result.success);
        assert.deepEqual(result.errors.map((error) => error.segments.slice(-3)),
          [["sections", 0, revision ? "revision" : "factory"]]);
      } finally {
        second.close();
      }
    }
    const conflict = AutoMovieHumanParameters.admit({ ...parameters, design: { parts: {
      sections: [choice, { ...choice, side: undefined }, { ...choice, region: "pelvis" },
        { ...choice, region: "thumb", factory: "constructor" }],
    } } }, factories);
    assert.ok(!conflict.success && conflict.value);
    assert.deepEqual(conflict.errors.map((error) => error.path),
      ["1", "2.side", "3.factory"].map((key) => "$.design.parts.sections." + key));
    assert.deepEqual(conflict.value.parameters.design?.parts?.sections, [choice, { ...choice, side: "left" }]);
  } finally {
    compiler.close();
    shared.close();
  }
});
