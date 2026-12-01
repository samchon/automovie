import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanMaterialContactPrepareFloor } from "../../posture/internal/humanMaterialContactPrepareFloor";

/*
 * The lie's base window from the settled instant: the seat bearing for a seated
 * position, else the back lying for every lying position (the contact parts
 * have no chest or side); the plan adds the feet's pivots after it.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `contacts`.
 */
export function lieDownContacts(
  prepared: ILieDownContactsPrepared,
): IAutoMovieMotionHumanContactWindow[] {
  const {
    body,
    posture,
    position,
    sitting,
    settled,
  }: ILieDownContactsPrepared = prepared;
  if (sitting)
    return [
      {
        // Seated on the floor, the seat bears, and the base the next action is entered on is a seated one.
        part: "seat",
        kind: "seat",
        from: settled,
        to: 1,
        support: { kind: "ground" },
      },
    ];
  const region: AutoMovieHumanoidRegion =
    position === "prone"
      ? "sternum"
      : position.endsWith("Left")
        ? "ribsLeft"
        : position.endsWith("Right")
          ? "ribsRight"
          : "upperBack";
  const torso: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    humanMaterialContactPrepareFloor(
      body,
      new Set(["hips", "spine", "chest"]),
    )(posture, 0);
  const head: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    humanMaterialContactPrepareFloor(body, new Set(["head"]))(posture, 0);
  function near(
    data: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
  ): data is IAutoMovieMotionHumanContactWindow.IMaterial {
    return data !== undefined && Math.abs(data.clearance) <= HUMAN_FOOT_BEARING;
  }
  return [
    ...(near(torso)
      ? [
          {
            part:
              region === "upperBack" ? ("back" as const) : ("chest" as const),
            kind: "lie" as const,
            region,
            from: settled,
            to: 1,
            support: { kind: "ground" as const },
            material: torso,
          },
        ]
      : []),
    ...(near(head)
      ? [
          {
            part: "head" as const,
            kind: "bear" as const,
            region: "headBack" as const,
            from: settled,
            to: 1,
            support: { kind: "ground" as const },
            material: head,
          },
        ]
      : []),
  ];
}

/*
 * The `contacts` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `contacts`.
 */
export interface ILieDownContactsPrepared {
  /*
   * Body carrying the displayed colliders.
   */
  body: IAutoMovieMotionHumanBody;
  /*
   * The settled posture whose exterior receives support.
   */
  posture: IAutoMovieMotionHumanPosture;
  /*
   * The intended lying position.
   */
  position: IAutoMovieMotionHumanLieDown.Position;
  /*
   * The `sitting` `lieDown.plan` prepared.
   */
  sitting: boolean;

  /*
   * The `settled` `lieDown.plan` prepared.
   */
  settled: number;
}
