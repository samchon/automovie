import type { IAutoMovieHumanInput } from "@automovie/interface";

import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";

/*
 * The two performers of an affection case, trained: `a` at the origin heading
 * +Z and `b` the gap ahead, facing `a` or turned the same way.
 * Parameter body: The body both carry.
 * Parameter facing: Whether `b` turns to face `a`.
 * Parameter gap: Metres from `a` to `b` along +Z.
 * Returns: The performers, `a` first.
 */
export function affectionCasePerformers(
  body: string | IAutoMovieHumanInput,
  facing: boolean,
  gap: number,
): IMotionFeatureCase.IPerformer[] {
  return [
    {
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    },
    {
      subject: "b",
      body,
      at: { x: 0, y: 0, z: gap },
      yaw: facing ? 180 : 0,
      proficiency: { type: "level", level: "trained" },
    },
  ];
}
