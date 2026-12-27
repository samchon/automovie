import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * What holds a tent up and out: a ridge pole on an upright in the middle of the
 * cabin, a pole at each corner of the frame, and three guy lines on each side
 * that run from the eaves to a peg.
 *
 * @param build How thick they are and where the pegs stand.
 * @param colors The color of each.
 */
export function declareTentFrame(
  { pole, line, reach, peg }: Readonly<AutoMovieArchetypeTent.IBuild>,
  colors: Readonly<Record<"poles" | "lines" | "pegs", string>>,
): readonly Part[] {
  const ridge = quantity<Dimension>("ridge");
  const centre = quantity<Dimension>("centre");
  const wall = quantity<Dimension>("wall");
  const canvas = quantity<Dimension>("canvas");
  const halfWidth = scaled<Dimension>(0.5, quantity<Dimension>("width"));
  const slope = {
    operator: "/",
    left: difference<Dimension>(centre, wall),
    right: halfWidth,
  } as const;
  // The ridge pole touches both slopes of the roof from below.
  const bearer: Bind = difference<Dimension>(
    centre,
    scaled<Dimension>(pole, {
      function: "sqrt",
      of: sum<Dimension>(1, { operator: "*", left: slope, right: slope }),
    }),
  );
  const corner = difference<Dimension>(halfWidth, sum<Dimension>(canvas, pole));
  const end = difference<Dimension>(scaled<Dimension>(0.5, ridge), pole);
  const bar = (
    id: string,
    color: string,
    radius: number,
    from: IPlace,
    to: IPlace,
  ): Part => ({
    id,
    color,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
    },
  });
  return [
    bar("poleRidge", colors.poles, pole, { y: bearer, z: scaled<Dimension>(-0.5, ridge) }, { y: bearer, z: scaled<Dimension>(0.5, ridge) }),
    bar("poleMiddle", colors.poles, pole, { y: canvas }, { y: difference<Dimension>(bearer, pole) }),
    ...SIDES.flatMap(([side, x]) => [
      ...ENDS.map(([name, z]) => {
        const at = { x: scaled<Dimension>(x, corner), z: scaled<Dimension>(z, end) };
        return bar(`pole${name}${side}`, colors.poles, pole, at, { ...at, y: wall });
      }),
      ...ROWS.flatMap(([row, z]) => {
        const along: Bind = scaled<Dimension>(0.5 * z, ridge);
        const out: Bind = scaled<Dimension>(x, sum<Dimension>(halfWidth, scaled<Dimension>(reach, wall)));
        const top: IPlace = { x: out, y: peg.stands, z: along };
        return [
          bar(`line${row}${side}`, colors.lines, line, { x: scaled<Dimension>(x, halfWidth), y: wall, z: along }, top),
          bar(`peg${row}${side}`, colors.pegs, peg.radius, { x: out, z: along }, top),
        ];
      }),
    ]),
  ];
}
type Dimension = AutoMovieArchetypeTent.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

type IPlace = { x?: Bind; y?: Bind; z?: Bind };

const SIDES = [
  ["Left", 1],
  ["Right", -1],
] as const;
const ENDS = [
  ["Front", 1],
  ["Back", -1],
] as const;
const ROWS = [
  ["Front", 1],
  ["Middle", 0],
  ["Back", -1],
] as const;
