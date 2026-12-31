import type { IAutoMovieHumanParts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import type { IHumanHeadLayout } from "../../model/IHumanHeadLayout";
import { layHumanHeadLayout } from "../../model/layHumanHeadLayout";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { sketchHumanSkin } from "../sketchHumanSkin";

test("a shared layout draws each selected trunk region once and replays its findings in place", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const joints = humanCanonicalJointsOf(params);
  const body = humanBodyAnatomyResolve(params);
  const head = humanHeadAnatomyResolve(params, body);
  const calls: string[] = [];
  const studio: IAutoMovieHumanPartFactories.ISections = {
    revision: "1",
    prepare({ selection, stations, side }) {
      const { region } = selection;
      calls.push(side ? region + "." + side : region);
      return {
        stations: region === "neck" ? [] : stations.map((station) => ({
          ...station, front: station.front + selection.profile![0]!,
        })),
        notes: [{ node: "input", contract: "selected section", detail: region }],
      };
    },
  };
  const factories = { sections: { studio } };
  const draw = (sections: IAutoMovieHumanParts.ISection[], read?: IHumanHeadLayout.Read) =>
    sketchHumanSkin(joints, body, head, undefined, undefined, { sections }, factories, undefined, undefined, read);
  const edit = (amount: number): IAutoMovieHumanParts.ISection[] => [
    { region: "trunk", factory: "studio", revision: "1", profile: [amount] },
    { region: "chest", factory: "anatomical", revision: "1" },
    { region: "upperArm", side: "left", factory: "studio", revision: "1", profile: [0.01] },
    ...(amount ? [{ region: "neck" as const, factory: "studio", revision: "1" }] : []),
  ];
  const baseline = draw(edit(0));
  const changed = draw(edit(0.02));
  assert.deepEqual(calls.splice(0), ["trunk", "upperArm.left", "trunk", "upperArm.left", "neck"]);
  assert.notDeepEqual(changed.sketches.trunk, baseline.sketches.trunk);
  assert.deepEqual(changed.notes.slice(0, 4).map(({ node, contract }) => [node, contract]), [
    ["trunk", "selected section"], ["upperArm", "selected section"],
    ["neck", "selected section"], ["neck", "ordered section joins"],
  ]);
  const layouts = new Map<string, IHumanHeadLayout>();
  const read: IHumanHeadLayout.Read = (input) => {
    const key = JSON.stringify(input.trunkSections);
    let layout = layouts.get(key);
    if (!layout) {
      layout = layHumanHeadLayout(input, factories);
      Object.freeze(layout.sectionNotes);
      layouts.set(key, layout);
    }
    return layout;
  };
  const work = [0, 0.02, 0.02, 0].map((amount) => {
    const actual = draw(edit(amount), read);
    const direct = amount ? changed : baseline;
    assert.deepEqual(actual.notes, direct.notes);
    assert.deepEqual(actual.sketches, direct.sketches);
    return calls.splice(0);
  });
  assert.deepEqual(work, [
    ["trunk", "upperArm.left"], ["trunk", "neck", "upperArm.left"],
    ["upperArm.left"], ["upperArm.left"],
  ]);
});
