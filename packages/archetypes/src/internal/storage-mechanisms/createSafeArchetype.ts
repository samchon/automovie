import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { angleLimit } from "../authored-measures/angleLimit";
import { withReference } from "../authored-measures/withReference";
import { dressModel } from "../detail-forms/dressModel";
import { SAFE_FITS } from "./SAFE_FITS";
import { SAFE_REFERENCE } from "./SAFE_REFERENCE";
import { SAFE_UNITS } from "./SAFE_UNITS";
import { declareSafe } from "./declareSafe";
import { safeDress } from "./safeDress";

/** A steel safe whose door opens. */
export function createSafeArchetype(
  { detail, ...params }: AutoMovieArchetypeSafe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSafe.Affordance, Dimension> {
  return dressModel(
    declareSafe(
      params,
      withReference<Dimension>(
        {
          family: "safe",
          units: SAFE_UNITS,
          seed,
          fixed: params,
          limits: {
            swing: turn(180, "The door opens until it lies along the front."),
            handleTurn: turn(180, "The handle is thrown at most half a turn."),
          },
          constraints: SAFE_FITS,
        },
        SAFE_REFERENCE,
      ),
    ),
    detail,
    safeDress(params.hinge === "right" ? 1 : -1),
  );
}

type Dimension = AutoMovieArchetypeSafe.Dimension;

/** A turn above zero, up to where the door or the handle ends. */
const turn = (
  maximum: number,
  reason: string,
): IAutoMovieModelLimit<Dimension> => ({
  ...angleLimit<Dimension>(0, maximum, reason),
  open: "minimum",
});
