import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanMaterialContactFloor } from "../../posture/internal/prepareHumanMaterialContactFloor";

export namespace lieDownContacts {
  /*
   * The lie's base window from the settled instant: the seat bearing for a seated
   * position, else the back lying for every lying position (the contact parts
   * have no chest or side); the plan adds the feet's pivots after it.
   *
   * Part of `lieDown.plan`, which prepares it once per plan.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The reader of the plan's `contacts`, at the settled posture whose
   * exterior receives support.
   */
  export function prepareLieDownContacts(
    prepared: ILieDownContactsPrepared,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanContactWindow[] {
    const { body, position, sitting, settled }: ILieDownContactsPrepared =
      prepared;
    if (sitting)
      return (): IAutoMovieMotionHumanContactWindow[] => [
        {
          // Seated on the floor, the seat bears, and the base the next action is entered on is a seated one.
          part: "seat",
          kind: "seat",
          start: settled,
          end: 1,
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
    const torsoFloor: ReturnType<typeof prepareHumanMaterialContactFloor> =
      prepareHumanMaterialContactFloor(body, ["hips", "spine", "chest"]);
    const headFloor: ReturnType<typeof prepareHumanMaterialContactFloor> =
      prepareHumanMaterialContactFloor(body, ["head"]);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanContactWindow[] => {
      const torso: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
        torsoFloor(posture, 0);
      const head: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
        headFloor(posture, 0);
      return [
        ...(near(torso)
          ? [
              {
                part:
                  region === "upperBack" ? ("back" as const) : ("chest" as const),
                kind: "lie" as const,
                region,
                start: settled,
                end: 1,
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
                start: settled,
                end: 1,
                support: { kind: "ground" as const },
                material: head,
              },
            ]
          : []),
      ];
    };
  }

  /*
   * Whether a material bears.
   */
  function near(
    data: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
  ): data is IAutoMovieMotionHumanContactWindow.IMaterial {
    return data !== undefined && Math.abs(data.clearance) <= HUMAN_FOOT_BEARING;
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
}
