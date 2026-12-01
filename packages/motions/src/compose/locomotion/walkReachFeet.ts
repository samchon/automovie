import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkFootEnd } from "./walkFoot";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkReachStance } from "./walkReachStance";

/*
 * Read final stance endpoints only when a grounded result consumes them.
 * Bearing stances are already fitted by the root solve; non-bearing stances are
 * needed at swing boundaries but are replaced by swing goals otherwise, so each
 * read of one places it at the final root.
 * Parameter left: The left foot's stance at the final root.
 * Parameter right: The right foot's.
 * Returns: Both exact endpoint, contact and pitch records, read when consumed.
 */
export function walkReachFeet(
  left: () => IWalkReachStance,
  right: () => IWalkReachStance,
): Pick<IWalkReachGround, "feet" | "contacts" | "pitches"> {
  return {
    feet: {
      get left(): IWalkFootEnd {
        return left().end;
      },
      get right(): IWalkFootEnd {
        return right().end;
      },
    },
    contacts: {
      get left(): IAutoMovieVector3 {
        return left().contact;
      },
      get right(): IAutoMovieVector3 {
        return right().contact;
      },
    },
    pitches: {
      get left(): number {
        return left().pitch;
      },
      get right(): number {
        return right().pitch;
      },
    },
  };
}
