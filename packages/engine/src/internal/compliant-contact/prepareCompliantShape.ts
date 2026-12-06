import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IRoundContact } from "../physical-pair-contact/IRoundContact";
import type { IShapeContact } from "../physical-pair-contact/IShapeContact";
import {
  prepareRoundContact,
} from "../physical-pair-contact/prepareRoundContact";
import {
  prepareShapeContact,
} from "../physical-pair-contact/prepareShapeContact";
import { round } from "../physical-pair-contact/round";
import type { ICompliantShape } from "./ICompliantShape";

/* Keep each preparation refusal at the affected pair's original read. */
export function prepareCompliantShape(
  shape: IAutoMoviePhysicalShape,
  hasPolytope: boolean,
): ICompliantShape {
  function prepareRound(): ICompliantShape["round"] {
    if (!round(shape)) return undefined;
    try {
      const prepared: IRoundContact = prepareRoundContact(shape);
      return () => prepared;
    } catch (error) {
      return () => {
        throw error;
      };
    }
  }
  if (!hasPolytope) return { round: prepareRound(), convex: undefined };
  try {
    const convex: IShapeContact = prepareShapeContact(
      shape,
    );
    const rounded: IRoundContact | null = convex.round;
    return {
      round: rounded === null ? undefined : () => rounded,
      convex: () => convex,
    };
  } catch (error) {
    return {
      round: prepareRound(),
      convex: () => {
        throw error;
      },
    };
  }
}
