import type {
  IAutoMovieModelCoupling,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { readJointLaw } from "../articulated-rig/readJointLaw";

/**
 * The joints that a coupling of a model ties for a pose, with its law or the mechanism that
 * gives one, or null where the rig alone reads it.
 */
export function readTie(coupling: IAutoMovieModelCoupling): ITie | null {
  switch (coupling.type) {
    case "sum":
    case "table": {
      const law: IJointLaw | null = readJointLaw(
        coupling,
        ({ of, axis }) => (axis === undefined ? of : null),
      );
      return law && { follower: law.id, leaders: lawLeaders(law), law };
    }
    case "rod":
    case "swing":
    case "loop":
    case "latch":
      return null;
    case "formula":
    case "line":
    case "linkage":
    case "passing":
    case "pickup":
    case "stroke":
      return {
        follower: coupling.follower.of,
        leaders: [coupling.leader.of],
        spec: coupling,
      };
  }
}

type Measured = Exclude<IAutoMovieModelCoupling, IAutoMovieRigCoupling>;

type ITie =
  & { readonly follower: string; readonly leaders: readonly string[] }
  & (
    | { readonly law: IJointLaw; readonly spec?: undefined }
    | { readonly law?: undefined; readonly spec: Measured }
  );
