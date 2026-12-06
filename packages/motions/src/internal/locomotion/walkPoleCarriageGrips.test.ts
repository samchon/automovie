import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWalkPoleFrameHand } from "../pole-vault/IWalkPoleFrameHand";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";
import { walkPoleCarriageGrips } from "./walkPoleCarriageGrips";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function hand(side: AutoMovieHumanSide): IWalkPoleFrameHand {
  return {
    side,
    held: { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    socket: ZERO,
    proximal: ZERO,
    grip: ZERO,
  };
}

function hold(prop: string, hands: IWalkPoleFrameHand[]): IWalkPoleCarriageHold {
  return {
    pole: { prop, hands, end: ZERO, axis: { x: 0, y: 0, z: 1 }, length: 4, fulcrum: 1 },
    shoulders: { left: ZERO, right: ZERO },
    fulcrum: ZERO,
    across: 0,
  };
}

test("grips the pole with each of its hands for the whole action", () => {
  assert.deepEqual(walkPoleCarriageGrips([hold("pole", [hand("left"), hand("right")])]), [
    { part: "leftHand", kind: "grip", start: 0, end: 1, support: { kind: "prop", subject: "pole" } },
    { part: "rightHand", kind: "grip", start: 0, end: 1, support: { kind: "prop", subject: "pole" } },
  ]);
});

test("lists the holds' grips in order and none without hands", () => {
  assert.deepEqual(
    walkPoleCarriageGrips([hold("a", [hand("right")]), hold("b", []), hold("c", [hand("left")])]).map(
      ({ part, support }: IAutoMovieMotionHumanContactWindow): readonly [string, string | undefined] => [
        part,
        support.kind === "prop" ? support.subject : undefined,
      ],
    ),
    [
      ["rightHand", "a"],
      ["leftHand", "c"],
    ],
  );
  assert.deepEqual(walkPoleCarriageGrips([]), []);
});
