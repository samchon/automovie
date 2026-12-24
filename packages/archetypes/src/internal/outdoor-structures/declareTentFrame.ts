import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeTent.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/**
 * What holds a tent up and out: a ridge pole on an upright in the middle of the
 * cabin, a pole at each corner of the frame, and three guy lines on each side
 * that run from the eaves to a peg as far out as the wall is high.
 */
export function declareTentFrame(): readonly Part[] {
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
    scaled<Dimension>(POLE, {
      function: "sqrt",
      of: sum<Dimension>(1, { operator: "*", left: slope, right: slope }),
    }),
  );
  const corner = difference<Dimension>(halfWidth, sum<Dimension>(canvas, POLE));
  const end = difference<Dimension>(scaled<Dimension>(0.5, ridge), POLE);
  const bar = (id: string, color: string, radius: number, from: IPlace, to: IPlace): Part => ({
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
    bar("poleRidge", STEEL, POLE, { y: bearer, z: scaled<Dimension>(-0.5, ridge) }, { y: bearer, z: scaled<Dimension>(0.5, ridge) }),
    bar("poleMiddle", STEEL, POLE, { y: canvas }, { y: difference<Dimension>(bearer, POLE) }),
    ...SIDES.flatMap(([side, x]) => [
      ...ENDS.map(([name, z]) => {
        const at = { x: scaled<Dimension>(x, corner), z: scaled<Dimension>(z, end) };
        return bar(`pole${name}${side}`, STEEL, POLE, at, { ...at, y: wall });
      }),
      ...ROWS.flatMap(([row, z]) => {
        const along: Bind = scaled<Dimension>(0.5 * z, ridge);
        const out: Bind = scaled<Dimension>(x, sum<Dimension>(halfWidth, wall));
        const top: IPlace = { x: out, y: PEG.stands, z: along };
        return [
          bar(`line${row}${side}`, ROPE, LINE, { x: scaled<Dimension>(x, halfWidth), y: wall, z: along }, top),
          bar(`peg${row}${side}`, STEEL, PEG.radius, { x: out, z: along }, top),
        ];
      }),
    ]),
  ];
}

type IPlace = { x?: Bind; y?: Bind; z?: Bind };

const SIDES = [["Left", 1], ["Right", -1]] as const;
const ENDS = [["Front", 1], ["Back", -1]] as const;
const ROWS = [["Front", 1], ["Middle", 0], ["Back", -1]] as const;

/** Authored radii of a pole and of a guy line, and what a driven peg shows over the ground, metres. */
const POLE: number = 0.0125;
const LINE: number = 0.003;
const PEG = { radius: 0.005, stands: 0.04 } as const;

const STEEL: string = "#9aa0a4";
const ROPE: string = "#d9d5c6";
