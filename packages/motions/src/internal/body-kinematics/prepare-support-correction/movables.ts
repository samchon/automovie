import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import {
  HUMAN_FIT_VARIABLES_BODY,
} from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import type { IContact } from "./IContact";
import type { IMovable } from "./IMovable";
import type { IPin } from "./IPin";

/**
 * The selected lumbar joint or the pelvis's place and the pinned limbs' joints,
 * always, and those of each contact's limb while it lasts.
 */
export function movables(
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contacts: readonly IContact[],
  pins: readonly IPin[],
): IMovable[] {
  return HUMAN_FIT_VARIABLES_BODY.flatMap(
    (variable: IAutoMovieMotionHumanJacobian.IVariable): IMovable[] => {
      if (variable.kind !== "angle")
        return variable.kind === "place" && window.by === "hips"
          ? [{ variable, open: () => true }]
          : [];
      const { bone: moved }: typeof variable = variable;
      function within(limb: readonly AutoMovieHumanoidBone[]): boolean {
        return limb.some(
          (bone: AutoMovieHumanoidBone): boolean => bone === moved,
        );
      }
      if (
        (window.by === "trunk" && moved === "spine") ||
        pins.some(({ limb }: IPin): boolean => within(limb))
      )
        return [{ variable, open: () => true }];
      const moving: readonly IContact[] = contacts.filter(
        ({ limb }: IContact): boolean => within(limb),
      );
      return moving.length === 0
        ? []
        : [
            {
              variable,
              open: (ratio) =>
                moving.some(({ open }: IContact): boolean => open(ratio)),
            },
          ];
    },
  );
}
