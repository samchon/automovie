import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { boxPiece } from "./boxPiece";

/**
 * A box of four walls and a floor, open at its top: `floor`, `front`, `back`, `left` and `right`.
 *
 * @param box Its outer sizes and boards, metres, and the height at which it stands.
 * @param more The matter of its boards and what carries it.
 */
export function openBoxPieces(
  box: {
    readonly width: IObjectPart.Measure;
    readonly height: IObjectPart.Measure;
    readonly depth: IObjectPart.Measure;
    readonly wall: IObjectPart.Measure;
    /** Thickness of the floor; that of the walls when absent. */
    readonly floor?: IObjectPart.Measure;
    /** Height of its underside above the object's origin; 0 when absent. */
    readonly stand?: IObjectPart.Measure;
    /** The walls it lacks, as where a hatch closes it. */
    readonly without?: readonly ("front" | "back" | "left" | "right")[];
  },
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3" | "on">,
): Record<string, IObjectPart.IPiece> {
  const { width, height, depth, wall } = box;
  const floor: IObjectPart.Measure = box.floor ?? wall;
  const stand: IObjectPart.Measure = box.stand ?? 0;
  const rise: IObjectPart.Measure = difference<string>(height, floor);
  const middle: IObjectPart.Measure = sum<string>(
    stand,
    sum<string>(floor, scaled<string>(0.5, rise)),
  );
  const x: IObjectPart.Measure = scaled<string>(0.5, difference<string>(width, wall));
  const z: IObjectPart.Measure = scaled<string>(0.5, difference<string>(depth, wall));
  const across: IObjectPart.Point = [width, rise, wall];
  const along: IObjectPart.Point = [
    wall,
    rise,
    difference<string>(depth, scaled<string>(2, wall)),
  ];
  const walls = {
    front: boxPiece(across, { ...more, at: [0, middle, z] }),
    back: boxPiece(across, { ...more, at: [0, middle, scaled<string>(-1, z)] }),
    left: boxPiece(along, { ...more, at: [x, middle, 0] }),
    right: boxPiece(along, { ...more, at: [scaled<string>(-1, x), middle, 0] }),
  };
  const pieces: Record<string, IObjectPart.IPiece> = {
    floor: boxPiece([width, floor, depth], {
      ...more,
      at: [0, sum<string>(stand, scaled<string>(0.5, floor)), 0],
    }),
  };
  for (const side of ["front", "back", "left", "right"] as const)
    if (box.without?.includes(side) !== true) pieces[side] = walls[side];
  return pieces;
}
