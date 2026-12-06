import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { HumanPerformanceState } from "../../performance-state/HumanPerformanceState";
import { prepareStationaryHumanMaterial } from "./prepareStationaryHumanMaterial";

describe("prepareStationaryHumanMaterial", () => {
  test("resolves stationary inter-performer material witnesses on a settled hold window and rejects inverted windows", async () => {
    const body = await humanFixtureBody("m-average");
    const state = new HumanPerformanceState({
      seed: "stationary-material",
      performers: [
        { subject: "a", body, at: { x: -0.26, y: 0, z: 0 }, yaw: 0 },
        { subject: "b", body, at: { x: 0.26, y: 0, z: 0 }, yaw: 0 },
      ],
      composition: {
        type: "parallel",
        children: [
          AutoMovieMotionHumanChain.subject("a").play({
            name: "standA",
            template: AutoMovieMotionHumanEveryday.stand,
            params: { hold: 2, sway: 0 },
          }).node,
          AutoMovieMotionHumanChain.subject("b").play({
            name: "standB",
            template: AutoMovieMotionHumanEveryday.stand,
            params: { hold: 2, sway: 0 },
          }).node,
        ],
      },
    });
    void AutoMovieMotionHumanPerformance;

    const first = state.people[0]!;
    const second = state.people[1]!;
    const read = prepareStationaryHumanMaterial(
      first,
      second,
      [
        {
          first: {
            bone: "leftUpperArm",
            point: { x: 0, y: 0, z: 0 },
            normal: { x: 1, y: 0, z: 0 },
            radius: 0.5,
          },
          second: {
            bone: "rightUpperArm",
            point: { x: 0, y: 0, z: 0 },
            normal: { x: -1, y: 0, z: 0 },
            radius: 0.5,
          },
        },
      ],
      0.5,
    );

    assert.equal(read({ start: 1.5, end: 0.5 }), undefined);
    const contacts = read({ start: 0.2, end: 1.8 });
    assert.ok(contacts !== undefined && contacts.length === 1);
    assert.equal(contacts![0]!.first.bone, "leftUpperArm");
    assert.equal(contacts![0]!.second.bone, "rightUpperArm");
  });
});
