import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { createHumanPerson } from "../../measure-estimate/createHumanPerson";
import { PEOPLE } from "../../test/people/PEOPLE";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanHeadForm } from "./prepareHumanHeadForm";

test.each([16, 32])("Reject nonfinite registered sections before spline preparation — %i head edits", (count) => {
  const { parameters: params } = createHumanPerson(PEOPLE.averageWoman);
  const measures = humanBodyAnatomyResolve(params);
  const head = humanHeadAnatomyResolve(params, measures);
  const original = HUMAN_HEAD_FORM.swellings;
  const edits = [
    { width: Infinity }, { height: NaN }, { place: -Infinity }, { direction: NaN },
    { above: Infinity }, { below: Infinity }, { sex: { male: NaN, female: 1 } },
    { sex: { female: Infinity, male: 1 } },
  ];
  const changes = (i: number) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const invalid = edits[i % edits.length]!;
    const calls: string[] = [];
    const factories: IAutoMovieHumanPartFactories = { features: {
      skull: { region: "skull", revision: "1", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"skull">) {
        calls.push("skull");
        return { mastoid: { ...anatomical().mastoid!, ...invalid } };
      } },
      face: { region: "face", revision: "1", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"face">) {
        calls.push("face");
        const profile = anatomical();
        assert.equal(profile, anatomical());
        return { ...profile, chin: { ...profile.chin!, height: 0.05 + i / 1000 } };
      } },
      brow: { region: "brow", revision: "1", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"brow">) {
        calls.push("brow");
        const profile = anatomical();
        return { ...profile, browRidge: { ...profile.browRidge!, ...invalid } };
      } },
    } };
    const features = prepareHumanFeatures(
      (["brow", "face", "skull"] as const).map((region) => ({ region, factory: region, revision: "1" })),
      factories, {}, measures, head, 0.25, notes,
    );
    const form = prepareHumanHeadForm(features);
    return { notes, calls, form };
  };
  const first = changes(0);
  const failures: number[] = [];
  for (let i = 0; i < count; ++i) {
    const { notes, calls, form } = changes(i);
    assert.deepEqual(calls, ["skull", "face", "brow"]);
    assert.equal(form.swellings.chin!.height, 0.05 + i / 1000);
    if (notes.length !== 2) failures.push(i);
    else {
      assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), [
        ["skull", "compatible facial joins"], ["brow", "compatible facial joins"],
      ]);
      assert.deepEqual(form.swellings, { ...original, chin: { ...original.chin!, height: 0.05 + i / 1000 } });
    }
    assert.equal(prepareHumanHeadForm(undefined), HUMAN_HEAD_FORM);
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(changes(0), first);
});
