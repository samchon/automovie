import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanTurnOver } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { support } from "./support";

describe("support", () => {
  const root = { x: 0.2, y: 0.45, z: -1 };
  // The support reads only the entry root and the named prop's affordances.
  const context = {
    entry: { posture: { root } },
    prop: (id: string) => ({
      prop: {
        affordances:
          id === "bed"
            ? [
                { id: "mattress", kind: "surface" },
                { id: "edge", kind: "seat" },
              ]
            : undefined,
      },
    }),
  } as unknown as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>;
  const on = (fields: object): IAutoMovieMotionHumanTurnOver.IOn => fields as IAutoMovieMotionHumanTurnOver.IOn;
  const refused = (value: string) => (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "affordance" &&
    error.axis === "on" &&
    error.value === value &&
    error.reason === `the prop declares no lying surface named ${value}`;

  test("turns over on the surface under the entry root when no prop is named", () => {
    assert.deepEqual(support(context, undefined), { type: "surface", under: root });
  });

  test("turns over on the prop's named lying surface", () => {
    assert.deepEqual(support(context, on({ prop: "bed", surface: "mattress" })), {
      type: "site",
      entity: "bed",
      site: "mattress",
    });
  });

  test("refuses a surface the prop does not declare as one to lie on", () => {
    assert.throws(() => support(context, on({ prop: "bed", surface: "edge" })), refused("edge"));
    assert.throws(() => support(context, on({ prop: "bed" })), refused("surface"));
    assert.throws(() => support(context, on({ prop: "chair", surface: "mattress" })), refused("mattress"));
  });
});
