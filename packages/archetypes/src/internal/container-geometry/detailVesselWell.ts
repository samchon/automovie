import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IVesselInputs } from "./IVesselInputs";

/**
 * The turned wall and lip of a vessel well.
 *
 * @param rows How the wall leaves its straight flare, in shares of the height and of the way
 *   from foot to rim.
 * @param bead How far the lip rolls out, metres.
 */
export function detailVesselWell(
  build: IVesselInputs.IWellBuild,
  { rows, bead }: {
    readonly rows?: readonly (readonly [at: number, share: number])[];
    readonly bead?: IAutoMovieModelDeclaration.IExpression<never>;
  } = {},
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const { wall, floor, foot } = build;
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const height = difference<Dimension>(quantity("height"), floor);
  return [{
    part: "wall",
    form: turnedWall<Dimension>({ foot: scaled(foot, radius), rim: radius, wall, height, rows, bead }),
  }];
}

type Dimension = IVesselInputs.Dimension;
