import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IVesselInputs } from "./IVesselInputs";
import { rimSector } from "./rimSector";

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

/** At high detail draw the melted rim of each arc, or the whole lip if there are no cuts. */
export function detailNotches(
  build: IVesselInputs.IWellBuild,
  notches: IVesselInputs.INotches,
  plain: AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"],
): IAutoMovieModelDeclaration.IGroup<Dimension> {
  const { wall, floor, foot } = build;
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const height = difference<Dimension>(quantity("height"), floor);
  const { count, turn, depth } = notches;
  return {
    index: "notch",
    count: { name: "notches", value: count, least: 0, reason: "The rim can be unbroken." },
    empty: { drawings: plain },
    each: {
      drawings: [{
        part: "rim-{notch}",
        form: turnedWall<Dimension | IAutoMovieCountedGroup.Index>({
          foot: scaled(difference<never>(1, scaled<never>(depth, difference<never>(1, foot))), radius),
          rim: radius,
          wall,
          height: scaled(depth, height),
          arc: rimSector<IAutoMovieCountedGroup.Index>({ dimension: "{notch}" }, count, turn).arc,
        }),
      }],
    },
  };
}

type Dimension = IVesselInputs.Dimension;
