import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { performers } from "./performers";

function ensemble(body: IAutoMovieMotionHumanBody, details: readonly IAutoMovieMotionHumanEnsemble.Detail[]): IAutoMovieMotionHumanEnsemble.IEnsemble {
  return {
    input: {
      id: "crowd",
      seed: "s",
      count: details.length,
      get bodies(): never {
        throw new Error("performers read no body pool");
      },
    },
    members: details.map((detail, index: number): IAutoMovieMotionHumanEnsemble.IMember => ({
      index,
      subject: `crowd.${index}`,
      role: null,
      body,
      pool: 0,
      attributes: { morale: index / 10 },
      proficiency: { type: "level", level: index === 0 ? "elite" : "novice" },
      place: { at: { x: index, y: 0, z: -index }, yaw: 30 * index },
      slot: null,
      detail,
      prop: (name: string): string => `crowd.${index}.${name}`,
    })),
  };
}

describe("performers", () => {
  test("carries each performed member's subject, body, place, proficiency and attributes", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const crowd = ensemble(body, ["full", "instanced"]);
    assert.deepEqual(
      performers(crowd),
      crowd.members.map((m) => ({
        subject: m.subject,
        body: m.body,
        at: m.place.at,
        yaw: m.place.yaw,
        proficiency: m.proficiency,
        attributes: m.attributes,
      })),
    );
  });

  test("leaves population members out and keeps member order", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const crowd = ensemble(body, ["population", "full", "population", "instanced"]);
    assert.deepEqual(performers(crowd).map(({ subject }) => subject), ["crowd.1", "crowd.3"]);
    assert.deepEqual(performers(ensemble(body, ["population"])), []);
  });
});
