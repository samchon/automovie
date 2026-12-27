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
  build: IVesselInputs.IWellBuild & { notches?: IVesselInputs.INotches },
  { rows, bead }: {
    readonly rows?: readonly (readonly [at: number, share: number])[];
    readonly bead?: number;
  } = {},
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const { wall, floor, foot, notches } = build;
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const height = difference<Dimension>(quantity("height"), floor);
  if (notches === undefined)
    return [{ part: "wall", form: turnedWall<Dimension>({ foot: scaled(foot, radius), rim: radius, wall, height, rows, bead }) }];
  const { count, turn, depth } = notches;
  const pitch: number = 360 / count;
  // The arcs of the rim stand between the notches, on the plain wall below them.
  return Array.from({ length: count }, (_, i) => ({
    part: `rim-${i}`,
    form: turnedWall<Dimension>({
      foot: scaled(foot + (1 - foot) * (1 - depth), radius),
      rim: radius,
      wall,
      height: scaled(depth, height),
      arc: {
        from: i * pitch - (pitch - turn) / 2,
        to: i * pitch + (pitch - turn) / 2,
      },
    }),
  }));
}

type Dimension = IVesselInputs.Dimension;
