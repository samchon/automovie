import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkFootEnd } from "./walkFoot";

/*
 * Read final stance endpoints only when a grounded result consumes them.
 * Bearing stances are already fitted by the root solve; non-bearing stances are
 * needed at swing boundaries but are replaced by swing goals otherwise.
 * Parameter held: The root solver's final bearing endpoints and contact offsets.
 * Parameter bearing: Which stances participated in that root solve.
 * Parameter complete: Fit the requested remaining stance at the same final root
 * once.
 * Returns: Both exact endpoint and contact records, with deferred inactive
 * reads.
 */
export function walkReachFeet(
  held: Pick<IWalkReachGround, "feet" | "contacts">,
  bearing: Readonly<Record<AutoMovieHumanSide, boolean>>,
  complete: (side: AutoMovieHumanSide) => void,
): Pick<IWalkReachGround, "feet" | "contacts"> {
  const pending: Record<AutoMovieHumanSide, boolean> = {
    left: true,
    right: true,
  };
  function ensure(side: AutoMovieHumanSide): void {
    if (bearing[side] || !pending[side]) return;
    complete(side);
    pending[side] = false;
  }
  return {
    feet: {
      get left(): IWalkFootEnd {
        ensure("left");
        return held.feet.left;
      },
      get right(): IWalkFootEnd {
        ensure("right");
        return held.feet.right;
      },
    },
    contacts: {
      get left(): IAutoMovieVector3 {
        ensure("left");
        return held.contacts.left;
      },
      get right(): IAutoMovieVector3 {
        ensure("right");
        return held.contacts.right;
      },
    },
  };
}
