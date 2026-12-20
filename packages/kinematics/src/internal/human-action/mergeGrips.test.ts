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
});
