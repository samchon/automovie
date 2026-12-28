import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanLidShares } from "../eye-rig/listHumanLidShares";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import { prepareRegisteredHumanSkin } from "./prepareRegisteredHumanSkin";
import { selectHumanJawFace } from "./selectHumanJawFace";

test.each([16, 32])("Limit eyelid scratch storage and gain validation to the active support — %i idle chains", (count) => {
  const visits: number[] = [];
  const bind = (gains?: IHumanFaceSkinInput["gains"]) => {
    let read = 0;
    const chains: IHumanFaceSkinInput["chains"] = Array.from({ length: count }, () => ({
      expressionJoints: [],
      floor: null,
      get motions() {
        ++read;
        return [];
      },
    }));
    const { prepared } = prepareRegisteredHumanSkin(createHumanTubeConstruction(1, {
      contact: false,
      gains,
      keep: <I, O>(stage: string, run: (input: I) => O, input: I): O =>
        run(stage === "face" ? { ...input, chains } : input),
    }), "tube");
    visits.push(read);
    return {
      notes: prepared.constructionDiagnostics.filter(({ contract }) =>
        contract === "a strength belongs to a motion of the skin, the lids or the tongue"),
      channels: prepared.model.rig!.rig.channels,
    };
  };
  const plain = bind();
  assert.deepEqual(plain.notes, []);
  assert.deepEqual(bind({}), plain);
  const edited = bind({ absentA: 1, eyeBlinkLeft: 1, absentB: 0 });
  assert.deepEqual(edited.notes.map(({ node, detail }) => [node, detail]), ["absentA", "absentB"].map((name) => [
    "face", `The face has no motion ${name} whose strength could change. The jaw and the eyeballs move by their own measures.`,
  ]));
  assert.deepEqual(edited.channels, plain.channels);
  assert.deepEqual(bind(), plain);
  assert.equal(visits[0], 0, JSON.stringify(visits));
  assert.equal(visits[1], 0);
  assert.ok(visits[2]! <= count);
  assert.equal(visits[3], 0);
});

test.each([16, 32])("a bound side replaces only its own lid targets among %i face shapes", (count) => {
  const shares = listHumanLidShares();
  const names = ["eyeBlinkLeft", "jawOpen", "eyeBlinkRight", "eyeBlink", "browDownLeft"];
  const carried = Array.from({ length: count }, (_, i) => ({
    name: names[i % names.length]!,
    indices: [i], positions: [i, 0, 0], normals: null,
  }));
  for (const eyes of [[], ["rightEye"], ["leftEye"], ["leftEye", "rightEye"], []] as const) {
    let visits = 0;
    const sides = eyes.map((bone) => ({ get eye() { ++visits; return bone; } }));
    const expected = carried.filter((target) =>
      !sides.some((side) => shares.some(([name]) =>
        target.name === name + (HUMAN_JOINT_TABLE.get(side.eye)?.side === "left" ? "Left" : "Right"))));
    const direct = visits;
    visits = 0;
    assert.deepEqual(selectHumanJawFace([], sides, shares), []);
    assert.equal(visits, 0);
    const kept = selectHumanJawFace(carried, sides, shares);
    assert.equal(visits, eyes.length);
    if (eyes.length) assert.ok(direct > count);
    else assert.equal(kept, carried);
    assert.deepEqual(kept, expected);
    kept.forEach((target, i) => assert.equal(target, expected[i]));
  }
});
