import type { IAutoMovieMotionHumanEnsemble, IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { groupStation } from "./groupStation";

/** Two members; a refused station reads no anatomy. */
function ensemble(formation?: IAutoMovieMotionHumanFormation, id: string = "file"): IAutoMovieMotionHumanEnsemble.IEnsemble {
  return {
    input: {
      id,
      seed: "s",
      count: 2,
      ...(formation === undefined ? {} : { formation }),
      get bodies(): never {
        throw new Error("a station reads no body pool");
      },
    },
    members: [0, 1].map((index: number): IAutoMovieMotionHumanEnsemble.IMember => ({
      index,
      subject: `${id}.${index}`,
      role: null,
      get body(): never {
        throw new Error("a refused station reads no anatomy");
      },
      pool: 0,
      attributes: {},
      proficiency: { type: "level", level: "trained" },
      place: { at: { x: index, y: 0, z: 0 }, yaw: 0 },
      slot: null,
      detail: "full",
      prop: (name: string): string => `${id}.${index}.${name}`,
    })),
  };
}

const ONE_SLOT: IAutoMovieMotionHumanFormation = {
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
  blocks: [{ layout: { kind: "arc", radius: 2, arcDegrees: 90 }, count: 1 }],
};

const refusedOn = (kind: string, axis: string) => (error: unknown): boolean =>
  error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;

describe("groupStation", () => {
  test("refuses a member with no formation given or created", () => {
    const group = ensemble();
    assert.throws(() => groupStation({ ensemble: group, member: group.members[0]! }), refusedOn("parameter", "formation"));
  });

  test("refuses a member beyond the formation's slots, whichever formation supplies them", () => {
    const own = ensemble(ONE_SLOT);
    assert.throws(() => groupStation({ ensemble: own, member: own.members[1]! }), refusedOn("participant", "member"));
    const bare = ensemble();
    assert.throws(
      () => groupStation({ ensemble: bare, member: bare.members[1]!, formation: ONE_SLOT }),
      refusedOn("participant", "member"),
    );
  });

  test("refuses a member of another group", () => {
    const group = ensemble(ONE_SLOT);
    const stranger: IAutoMovieMotionHumanEnsemble.IMember = ensemble(ONE_SLOT, "other").members[0]!;
    assert.throws(() => groupStation({ ensemble: group, member: stranger }), refusedOn("participant", "member"));
  });
});
