import type { IDanceRoutine } from "./IDanceRoutine";

/** One foot out, the other beside it, and back again. */
export function sideSteps(out: number): readonly IDanceRoutine.IStep[] {
  return [
    { at: 0, side: "left", out },
    { at: 4, side: "right", out: -out },
    { at: 8, side: "right", out: 0 },
    { at: 12, side: "left", out: 0 },
  ];
}
