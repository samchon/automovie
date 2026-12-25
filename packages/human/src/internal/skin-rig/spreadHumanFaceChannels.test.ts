import type { IAutoMovieRigPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FACE_STAND_INS } from "../face-channels/HUMAN_FACE_STAND_INS";
import { spreadHumanFaceChannels } from "./spreadHumanFaceChannels";

type Row = readonly [channel: string, neighbours: readonly (readonly [string, number])[]];

/** A channel that some faces lack, with the neighbours that play it. */
const [LACKED, NEIGHBOURS]: Row = Object.entries(HUMAN_FACE_STAND_INS)[0] as Row;

/** A face with every channel but the lacked one. */
const has = ({ of }: { readonly of: string }): boolean => of !== LACKED;

function read(values: readonly IAutoMovieRigPose.IValue[], of: string): number {
  return values.filter(({ coordinate }) => coordinate.of === of).at(-1)?.value ?? 0;
}

describe("spreadHumanFaceChannels", (): void => {
  test("a channel that the face lacks plays on its neighbours, over what they show", (): void => {
    const [[first, share]] = NEIGHBOURS as readonly [readonly [string, number]];
    const spread = spreadHumanFaceChannels(
      [{ coordinate: { of: first }, value: 0.1 }, { coordinate: { of: LACKED }, value: 0.5 }], has,
    );
    assert.ok(spread.every(({ coordinate }) => coordinate.of !== LACKED));
    assert.ok(Math.abs(read(spread, first) - Math.min(1, 0.1 + share * 0.5)) < 1e-12);
    for (const [other, part] of NEIGHBOURS.slice(1))
      assert.ok(Math.abs(read(spread, other) - part * 0.5) < 1e-12);
  });

  test("a neighbour is never moved past its whole motion", (): void => {
    const [[first]] = NEIGHBOURS as readonly [readonly [string, number]];
    const spread = spreadHumanFaceChannels(
      [{ coordinate: { of: first }, value: 1 }, { coordinate: { of: LACKED }, value: 5 }], has,
    );
    for (const [other] of NEIGHBOURS) assert.ok(read(spread, other) <= 1);
  });

  test("a face that has the channel, a turn and an unknown name keep their values", (): void => {
    const values: readonly IAutoMovieRigPose.IValue[] = [
      { coordinate: { of: LACKED }, value: 0.5 },
      { coordinate: { of: "leftUpperArm", axis: "abduction" }, value: 20 },
    ];
    assert.equal(spreadHumanFaceChannels(values, (): boolean => true), values);
    const unknown: readonly IAutoMovieRigPose.IValue[] = [{ coordinate: { of: "noChannel" }, value: 0.5 }];
    assert.equal(spreadHumanFaceChannels(unknown, (): boolean => false), unknown);
  });
});
