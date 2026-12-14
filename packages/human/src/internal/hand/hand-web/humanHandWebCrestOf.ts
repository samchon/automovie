import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandClear,
  IAutoMovieHumanHandWeb,
} from "@automovie/interface";

/**
 * A web's crest in the form, as the surface builds it: a round margin half its
 * pinches' chord past their middle, along the parent's own surface there.
 */
export function humanHandWebCrestOf(
  ring: IAutoMovieHumanHandWeb.CrestOfRing,
  outward: IAutoMovieHumanHandWeb.CrestOfOutward,
  from: number,
  to: number,
): IAutoMovieHumanHandClear {
  const A: AutoMovieVector3Tuple = ring(from);
  const B: AutoMovieVector3Tuple = ring(to);
  const xi: AutoMovieVector3Tuple = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(B, A),
  );
  const mean: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    outward(from),
    outward(to),
  );
  const ea: AutoMovieVector3Tuple = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(
      mean,
      AutoMovieCoreSolidVector.scale(
        xi,
        AutoMovieCoreSolidVector.dot(mean, xi),
      ),
    ),
  );
  const rho: number =
    AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.sub(B, A)) / 2;
  return {
    point: AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(
        AutoMovieCoreSolidVector.add(A, B),
        0.5,
      ),
      AutoMovieCoreSolidVector.scale(ea, rho),
    ),
    margin: rho + CREST_CLEARANCE,
  };
}

/**
 * How far a part's first own section stands past its webs' crests, beyond the margin's radius, mm of the form.
 */
const CREST_CLEARANCE: number = 2;
