import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanParts } from "@automovie/interface";
import { test, vi } from "vitest";

import { AutoMovieHumanModel, AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../../index";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_SECTION_PARTS } from "./HUMAN_SECTION_PARTS";
import { prepareHumanSections } from "./prepareHumanSections";

const REGIONS = [
  "neck", "chest", "trunk", "pelvis", "upperArm", "lowerArm", "upperLeg", "lowerLeg",
  "palm", "thumb", "index", "middle", "ring", "pinky", "foot", "bigtoe", "indextoe",
  "middletoe", "ringtoe", "littletoe",
] as const;

test("Reject nonfinite registered sections before spline preparation", () => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const studio: IAutoMovieHumanPartFactories.ISections = {
    revision: "a",
    prepare: ({ stations, selection }) => ({
      stations: stations.map((row) => {
        if (selection.region === "chest") return { ...row, front: NaN };
        if (selection.region === "upperArm") return { ...row, side: Infinity };
        return { ...row, front: row.front + 0.1 };
      }),
    }),
  };
  const sections = [
    { region: "chest", factory: "studio", revision: "a" },
    { region: "upperArm", side: "right", factory: "studio", revision: "a" },
    { region: "lowerArm", side: "right", factory: "studio", revision: "a" },
  ] as const;
  const factories = { sections: { studio } };
  const kept = prepareHumanSections(joints, body, undefined, [sections[2]], factories, 0.25, []);
  assert.ok(kept.right!.arm!.stations.some((row, i) => row.front !== HUMAN_ARM_FORM.stations[i]!.front));
  const counts = [16, 32].map((n) => {
    let bad = 0;
    let lost = 0;
    const selection = [{ region: "upperArm", factory: "anatomical", revision: "1" }] as const;
    const freeze = vi.spyOn(Object, "freeze");
    let copies: number;
    try {
      for (let i = 0; i < n; ++i) prepareHumanSections(joints, body, undefined, selection, factories, 0.25, []);
      copies = freeze.mock.calls.filter(([row]) => row && typeof row === "object" && "place" in row).length;
    } finally {
      freeze.mockRestore();
    }
    for (let i = 0; i < n; ++i) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const result = prepareHumanSections(joints, body, undefined, sections, factories, 0.25, notes);
      if (notes.map(({ node }) => node).join(",") !== "chest,upperArm.right" ||
        notes.some(({ contract }) => contract !== "ordered section joins")) ++bad;
      if (result.left.trunk || result.right?.arm?.stations.some((row, i) =>
        row.side !== kept.right!.arm!.stations[i]!.side || row.front !== kept.right!.arm!.stations[i]!.front)) ++lost;
      else assert.deepEqual(result, kept);
    }
    return [copies, bad, lost];
  });
  assert.deepEqual(counts, [[0, 0, 0], [0, 0, 0]]);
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

test("a failed trunk selection replays once while a valid left arm survives a failed right arm", () => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const calls: string[] = [];
  const studio: IAutoMovieHumanPartFactories.ISections = {
    revision: "a",
    prepare: ({ selection, side, stations }) => {
      calls.push(side ?? selection.region);
      if (side !== "left") throw new RangeError("No ordered radius.");
      return { stations: stations.map((row) => ({ ...row, front: row.front + 0.1 })) };
    },
  };
  const factories = { sections: { studio } };
  const trunk = { region: "chest", factory: "studio", revision: "a" } as const;
  const arm = { ...trunk, region: "upperArm" } as const;
  const sectionNotes: IAutoMovieConstructionDiagnostic[] = [];
  const sectionStarts: number[] = [];
  prepareHumanSections(joints, measures, undefined, [trunk], factories, 0.25, sectionNotes, { record: sectionStarts });
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const parts = prepareHumanSections(joints, measures, undefined, [arm, trunk], factories, 0.25, notes,
    { replay: { sectionStarts, sectionNotes: Object.freeze(sectionNotes) } });
  assert.deepEqual(calls, ["chest", "left", "right"]);
  assert.deepEqual(notes.map(({ node }) => node), ["upperArm.right", "chest"]);
  assert.match(notes[0]!.detail, /studio@a on right upperArm.*No ordered radius/);
  assert.equal(sectionNotes.length, 1);
  assert.ok(parts.left.arm);
  assert.equal(parts.right?.arm, undefined);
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


test("a section at the box diagonal has no positive superellipse exponent", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  let calls: number = 0;
  for (const square of [Math.SQRT2 - 1, 0.125]) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const result = prepareHumanSections(joints, measures, undefined, [
      { region: "lowerArm", side: "right", factory: "studio", revision: "a" },
    ], { sections: { studio: {
      revision: "a",
      prepare({ stations }) {
        ++calls;
        return { stations: stations.map((row) => ({ ...row, square })) };
      },
    } } }, 0.25, notes);
    assert.deepEqual(result.left, {});
    assert.equal(!!result.right?.arm, square === 0.125);
    assert.deepEqual(notes.map(({ node }) => node), square === 0.125 ? [] : ["lowerArm.right"]);
  }
  assert.equal(calls, 2);
});
