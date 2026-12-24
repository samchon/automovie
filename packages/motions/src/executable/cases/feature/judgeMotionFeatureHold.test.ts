import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeaturePromise } from "./judgeMotionFeaturePromise";

const FILM = { interval: { start: 0, end: 2 }, interactions: [], actions: [] } as unknown as Reader;

const WHOLE = { type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" } } as const;

/** A part of the film by its shares. */
function part(from: number, to: number) {
  const at = (share: number) => ({ type: "share", from: WHOLE.from, to: WHOLE.to, share } as const);
  return { type: "between", from: at(from), to: at(to) } as const;
}

const BALL = [{ id: "ball", kind: "sphere" }, { id: "stem", kind: "capsule" }] as unknown as readonly IAutoMoviePhysicalShape[];

function judge(
  promise: Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>, audit: Partial<Record<keyof Motion["audit"], unknown>>,
  shapes: readonly IAutoMoviePhysicalShape[] = BALL,
): boolean {
  return judgeMotionFeaturePromise({ audit } as unknown as Motion, FILM, promise, ["a"], undefined, () => shapes).passed;
}

test("a hand is widest within the asked part of its way", () => {
  const widest = {
    type: "widest", a: { type: "region", region: "thumbTipRight" }, b: { type: "region", region: "indexTipRight" },
    during: WHOLE, inside: part(0.6, 0.7),
  } as const;
  const opened = (filmSecond: number) => ({ compareFrames: () => ({ success: true, value: { value: 0.1, filmSecond } }) });
  assert.equal(judge(widest, opened(1.3)), true);
  assert.equal(judge(widest, opened(1.1)), false);
  assert.equal(judge(widest, opened(1.5)), false);
  assert.equal(judge(widest, { compareFrames: () => ({ success: false, errors: [] }) }), false);
});

test("a thing stays on the hand that carries it by its drift, not by its distance", () => {
  const stays = {
    type: "stays", point: { type: "site", prop: "cup", site: "grip" }, on: { type: "socket", socket: "gripRight" }, during: WHOLE,
  } as const;
  const carried = (drift: number) => ({
    compareFrames: (_film: Reader, { measure }: Motion.IFrameComparison) =>
      ({ success: true, value: { value: measure === "drift" ? drift : 1, filmSecond: 1 } }),
  });
  assert.equal(judge(stays, carried(0.0005)), true);
  assert.equal(judge(stays, carried(0.003)), false);
  assert.equal(judge({ ...stays, within: 0.005 }, carried(0.003)), true);
});

test("a hand wraps a thing when all five digits lie on one of its shapes and none enters", () => {
  const wraps = { type: "wraps", side: "right", prop: "cup", during: { type: "at", instants: [{ type: "film", bound: "end" }] } } as const;
  const gaps = (thumb: number, fingers: number, stem: number) => ({
    rigidGap: (_film: Reader, { bones, shape }: { bones: readonly AutoMovieHumanoidBone[]; shape: IAutoMoviePhysicalShape }) =>
      ({ success: true, value: shape.id === "stem" ? stem : bones[0]!.includes("Thumb") ? thumb : fingers }),
  });
  assert.equal(judge(wraps, gaps(0.001, 0.0015, 0.05)), true);
  assert.equal(judge(wraps, gaps(0.01, 0.0015, 0.05)), false);
  assert.equal(judge(wraps, gaps(0.001, -0.004, 0.05)), false);
  // Off the ball and on the stem.
  assert.equal(judge(wraps, gaps(0.02, 0.02, 0.001)), true);
  assert.equal(judge(wraps, gaps(0.001, 0.0015, 0.05), []), false);
});

test("an arm clears its own body and a thing by the deepest of its shapes", () => {
  const clears = { type: "clears", bones: ["rightHand"], prop: "cup", during: WHOLE } as const;
  const depths = (ball: number, stem: number, self = 0) => ({
    penetration: (_film: Reader, { shape }: { shape: IAutoMoviePhysicalShape }) =>
      ({ success: true, value: { self, rigid: shape.id === "stem" ? stem : ball } }),
  });
  assert.equal(judge(clears, depths(0, 0.001)), true);
  assert.equal(judge(clears, depths(0, 0.01)), false);
  assert.equal(judge(clears, depths(0.01, 0)), false);
  assert.equal(judge(clears, depths(0, 0, 0.02)), false);
  assert.equal(judge(clears, depths(0, 0), []), false);
});
