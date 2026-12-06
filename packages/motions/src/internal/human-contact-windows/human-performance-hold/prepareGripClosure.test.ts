import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareGripClosure } from "./prepareGripClosure";

describe("prepareGripClosure", () => {
  const closes: (subject: string, t: number) => boolean = prepareGripClosure(
    placed([
      { subject: "ann", side: "right", start: 2, end: 4 },
      { subject: "bob", side: "left", start: 3, end: 5, bone: "chest" },
      {
        subject: "cal",
        side: "left",
        start: 6,
        end: 7,
        mount: { prop: "cart", point: "bed" },
      },
    ]) as IHumanPerformanceState,
    "box",
  );

  test("matches a carrying hand that closes on the prop at that second", () => {
    assert.equal(closes("ann", 2), true);
    assert.equal(closes("ann", 2 + 5e-10), true);
  });

  test("misses another second, another performer, a bone carry or a mounted span", () => {
    assert.equal(closes("ann", 2 + 1e-6), false);
    assert.equal(closes("dee", 2), false);
    assert.equal(closes("bob", 3), false);
    assert.equal(closes("cal", 6), false);
  });
});

function placed(
  grips: IAutoMovieMotionHumanPerformanceState.IGrip[],
): Pick<IHumanPerformanceState, "people" | "props" | "index"> {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    people: [],
    props: [
      {
        prop: { subject: "box", frame, points: {} },
        frame: (): IAutoMovieRigidTransform => frame,
        grips,
        sharedCarry: [],
        tethered: [],
        writers: () => [],
        travel: () => undefined,
        flights: () => [],
      },
    ],
    index: {
      people: new Map(),
      props: new Map([["box", 0]]),
      anchors: new Map(),
      actions: new Map(),
    },
  };
}
