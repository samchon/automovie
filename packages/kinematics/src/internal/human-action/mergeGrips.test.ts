import { describe, expect, it } from "vitest";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { mergeGrips } from "./mergeGrips";

describe("held wrist ownership", () => {
  const guard: IGoalTrack = {
    performer: "defender", action: "guard", limb: "rightArm", start: 0, end: 4,
    transport: { prop: "foil", stop: 1 },
    at: () => ({ success: true, value: null }),
  };
  const parry: IGoalTrack = {
    performer: "defender", action: "parry", limb: "rightArm", start: 1, end: 3,
    held: "foil", at: () => ({ success: true, value: null }),
  };
  it("ends a passive carry at the first matching approach", () => {
    expect(mergeGrips([guard], [parry])).toEqual([{ ...guard, end: 1 }, parry]);
    expect(guard.end).toBe(4);
  });
  it("preserves overlapping commands and unrelated wrists for conflict admission", () => {
    for (const other of [{ ...parry, start: 0.5 }, { ...parry, held: "stick" },
      { ...parry, performer: "other" }, { ...parry, limb: "leftArm" as const }])
      expect(mergeGrips([guard], [other])).toEqual([guard, other]);
  });
  it("indexes each held target once across repeated carries and keeps the authored ordering", () => {
    let reads = 0;
    const grips = Array.from({ length: 128 }, (_, i) => ({
      ...guard, start: 4 * i, end: 4 * i + 4, transport: { prop: "foil", stop: 4 * i + 1 },
    }));
    const goals = grips.flatMap(({ start }) => [3, 2].map((offset) => ({
      ...parry, start: start + offset, end: start + offset + 1,
      get held() { reads++; return "foil"; },
    }))).reverse();
    const merged = mergeGrips(grips, goals);
    expect(reads).toBe(goals.length);
    expect(merged.slice(0, grips.length).map((row) => row.end)).toEqual(grips.map((row) => row.start + 2));
    expect(merged.slice(grips.length)).toEqual(goals);
  });
});
