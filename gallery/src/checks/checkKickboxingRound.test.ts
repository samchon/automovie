import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkReplant, supportOf } from "./checkKickboxingRound";

const kick = {
  id: "round",
  support: "left",
  launch: 0,
  impact: 0.47,
  recovered: 0.93,
  end: 0.93,
  next: 1.25,
  cues: [0.31],
} as const;

function foot(x: number, y: number, heel: number): IAutoMovieVector3[] {
  return [{ x, y: heel, z: -0.12 }, { x, y, z: 0 }, { x, y, z: 0.05 }];
}

function planted(t: number) {
  const raised = t > kick.launch && t < kick.recovered;
  const height = raised ? 0.4 : 0;
  return { left: foot(0, 0, raised ? 0.05 : 0), right: foot(0.3, height, height) };
}

test("the support is the foot declared to bear, whichever foot is lower", () => {
  const contact = (part: "leftFoot" | "rightFoot", start: number, end: number): IAutoMoviePerformanceReader.IContact => ({
    performer: "red", action: "kick", counterpart: null, part, kind: "plant", start, end,
    support: { kind: "ground", height: 0 },
  });
  const contacts: readonly IAutoMoviePerformanceReader.IContact[] = [
    contact("rightFoot", 0, 1), contact("leftFoot", 0, 0.2), contact("leftFoot", 0.8, 1),
    { ...contact("leftFoot", 0, 1), performer: "blu" },
  ];
  assert.equal(supportOf({ contacts }, "red", 0.5), "right");
  assert.throws(() => supportOf({ contacts }, "red", 0.1), /bears on rightFoot and leftFoot/);
  assert.throws(() => supportOf({ contacts: [] }, "red", 0.5), /bears on no foot/);
});

test("pivoting raises the heel but keeps the support ball in place", () => {
  checkReplant(kick, planted);
  assert.throws(() => checkReplant(kick, (t) =>
    t === 0.31 ? { ...planted(t), left: foot(0.01, 0, 0.05) } : planted(t)), /left.*slips/);
  assert.throws(() => checkReplant(kick, (t) =>
    t === kick.impact ? { ...planted(t), left: foot(0, -0.003, 0.05) } : planted(t)), /below floor/);
});

test("the kick completes its recoil and keeps the recovered plant to the next entry", () => {
  assert.throws(() => checkReplant({ ...kick, end: 0.9 }, planted), /cut before recovery/);
  assert.throws(() => checkReplant(kick, (t) =>
    t === kick.recovered ? { ...planted(t), left: foot(0, 0, 0.05) } : planted(t)), /heel stays raised/);
  for (const failure of [kick.recovered, 1, kick.next])
    assert.throws(() => checkReplant(kick, (t) =>
      t === failure ? { ...planted(t), right: foot(0.3, 0.03, 0.03) } : planted(t)), /right.*off support/);
});

test("the absolute floor and the returning heel are independent of the support ball", () => {
  assert.throws(() => checkReplant(kick, (t) => ({
    ...planted(t), left: foot(0, 0.0055, 0.0055),
  })), /left.*off support/);
  assert.throws(() => checkReplant(kick, (t) => ({
    ...planted(t), left: foot(0, 0.0049, -0.0019),
  })), /left.*off support/);
  for (const time of [kick.recovered, kick.next])
    assert.throws(() => checkReplant(kick, (t) => {
      const pose = planted(t);
      if (t === time) pose.left[0]!.x += 0.009;
      return pose;
    }), /left.*heel slips/);
});
