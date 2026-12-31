import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Row<D extends string> = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[];

/** What a carved piece shows in place of a level section with the eight corners of chamferedSection. */
export const WOOD_SECTIONS = {
  /** A neck that is round behind its flat face. */
  roundedBack<D extends string>(row: Row<D>) {
    const { y, right, left, face, back } = sides(row);
    const middle = mix(0.5, back, face);
    return AutoMovieArchetypeSketch.section<D>(y, [
      { point: [right, face], corner: true },
      { point: [left, face], corner: true },
      {
        center: { x: mix(0.5, left, right), y: middle },
        radii: { x: scaled(0.5, difference(right, left)), y: difference(middle, back) },
        from: 180,
        to: 360,
        start: { corner: true },
        end: { corner: true },
      },
    ]);
  },

  /** A board that is crowned across its face. */
  crownedFace<D extends string>(row: Row<D>) {
    const { y, right, left, face, back } = sides(row);
    const edge = mix(0.68, back, face);
    const shoulder = mix(0.93, back, face);
    return AutoMovieArchetypeSketch.section<D>(y, [
      { point: [left, back], corner: true },
      { point: [right, back], corner: true },
      { point: [right, edge], corner: true },
      { point: [scaled(0.5, right), shoulder] },
      { point: [0, face] },
      { point: [scaled(0.5, left), shoulder] },
      { point: [left, edge], corner: true },
    ]);
  },

  /** A box open at its face, in which the strings run to their pegs. */
  trough<D extends string>(row: Row<D>) {
    const { y, right, left, face, back } = sides(row);
    const floor = mix(0.28, back, face);
    const corner = (across: IDetailForm.Length<D>, out: IDetailForm.Length<D>) =>
      ({ point: [across, out] as const, corner: true });
    const inside = (side: IDetailForm.Length<D>) => scaled(0.62, side);
    return AutoMovieArchetypeSketch.section<D>(y, [
      corner(right, mix(0.12, back, face)),
      corner(right, face),
      corner(inside(right), face),
      corner(inside(right), floor),
      corner(inside(left), floor),
      corner(inside(left), face),
      corner(left, face),
      corner(left, mix(0.12, back, face)),
      corner(scaled(0.8, left), back),
      corner(scaled(0.8, right), back),
    ]);
  },
} as const;

/** The four sides of a section with the corners of chamferedSection. */
function sides<D extends string>(row: Row<D>) {
  return {
    y: row[0]!.y,
    right: row[2]!.x,
    left: row[7]!.x,
    face: row[4]!.z,
    back: row[0]!.z,
  };
}

function mix<D extends string>(
  share: number,
  from: IDetailForm.Length<D>,
  to: IDetailForm.Length<D>,
) {
  return sum(scaled(difference<D>(1, share), from), scaled(share, to));
}
