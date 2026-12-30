import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IVesselInputs } from "./IVesselInputs";

/** The lip under a lid's plate, drawn in where it enters the pot. */
export function detailVesselLid(
  { plate, lip, slack }: IVesselInputs.ILidBuild,
  wall: number,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const outer = difference<Dimension>(
    scaled(0.5, quantity<Dimension>("diameter")),
    sum<never>(wall, slack),
  );
  return [
    {
      part: "lid-lip",
      form: turnedWall<Dimension>({
        foot: difference(outer, scaled<never>(0.3, plate)),
        rim: outer,
        wall: plate,
        height: lip,
        rows: [
          [0, 0],
          [0.25, 1],
        ],
      }),
    },
  ];
}

type Dimension = IVesselInputs.Dimension;
