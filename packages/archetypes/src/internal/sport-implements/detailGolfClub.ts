import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { SPORT_DRESSES } from "./SPORT_DRESSES";

type Dimension = AutoMovieArchetypeGolfClub.Dimension;

/** How the four corners of the side draw in: the face's foot and top, then the back's top and foot. */
const HOLLOW = [[-0.1, 0.25], [-0.1, -0.3], [1.4, -0.5], [1.4, 0.4]] as const;
const SOLID = [[0, 0.3], [0, -0.5], [0, -0.5], [0, 0.3]] as const;

/** A club with a head rounded from heel to toe, a hollow one also toward its back. */
export function detailGolfClub(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeGolfClub.Affordance, Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
  /** Whether the back stands off the face, as a driver's does. */
  hollow: boolean,
): typeof model {
  return dressModel(model, detail, SPORT_DRESSES.golfClub, () => model.parts.flatMap((part) => {
    if (part.id !== "head") return [];
    const form = extrudedForm(part, hollow ? HOLLOW : SOLID, quantity<Dimension>("headHeight"), [
      [0, 0.34], [0.04, 0.2], [0.12, 0.1], [0.25, 0.03], [0.4, 0], [0.6, 0], [0.75, 0.03], [0.88, 0.1], [0.96, 0.2], [1, 0.34],
    ], hollow ? 0.3 : 0.15);
    return form ? [{ part: part.id, form }] : [];
  }));
}
