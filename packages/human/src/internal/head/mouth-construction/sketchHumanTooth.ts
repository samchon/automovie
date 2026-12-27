import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanCrownReach } from "./humanCrownReach";
import { humanMouthCell } from "./humanMouthCell";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Draw one tooth as a loft through its crown sketches, in millimetres.
 *
 * The sketches run on under the gum, narrowed to `ROOT` of the neck, and
 * close inside it. Where the gum has receded, the root goes on as far. A premolar or
 * molar loses a fossa between its cusps (`FOSSA`), and a molar also a groove from cheek
 * to tongue (`GROOVE`). They make the biting surface readable when the mouth opens.
 *
 * Derived: three cells lie across the last sketch. Every ball as wide as the
 * diagonal of a cubic lattice's cell holds a lattice point. A ball of
 * sqrt(3) / 3 = 0.58 of the edge's thickness therefore does, so the mesh cannot
 * lose the edge of an incisor and stops short of its tip by less than that.
 *
 * ESTIMATE: the roundest part of a crown has a quarter of its smaller side as radius,
 * which gives the cells for the accuracy asked for.
 *
 * @param tooth The tooth.
 * @param accuracy Greatest distance between the mesh and the crown, millimetres.
 * @reference J. H. Conway and N. J. A. Sloane, Sphere Packings, Lattices and
 *   Groups, Springer, chapter 4: the covering radius of the cubic lattice.
 */
export function sketchHumanTooth(
  tooth: IAutoMovieHumanToothPlacement,
  accuracy: number,
): AutoMovieGeometryLoftAssembly.INode {
  const { name, crown: { kind, width, depth, recession = 0 } } = tooth;
  const height: number = humanCrownReach(tooth.crown);
  const cell: number = humanMouthCell(Math.min(width, depth) / 4, accuracy);
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const row = (
    above: number, outline: readonly AutoMovieVector2Tuple[], scale: number,
  ): AutoMovieVector3Tuple[] =>
    outline.filter((_: unknown, i: number): boolean => i % 4 === 0)
      .map(([side, front]): AutoMovieVector3Tuple => crown.at(above, [side * scale, front * scale]));
  const fronts: number[] = crown.rows.at(-1)!.outline.map(
    ([, front]): number => front,
  );
  const body: AutoMovieGeometryLoftAssembly.INode = part(name, {
    detail: Math.min(cell, (Math.max(...fronts) - Math.min(...fronts)) / 3),
    start: crown.at(-recession - HUMAN_MOUTH_PRIOR_GINGIVA / 2, [0, 0]),
    end: crown.tip,
    rows: [
      row(
        -recession - HUMAN_MOUTH_PRIOR_GINGIVA / 4,
        crown.rows[0]!.outline,
        ROOT,
      ),
      ...crown.rows.map(({ above, outline }): AutoMovieVector3Tuple[] => row(above, outline, 1)),
    ],
  });
  if (kind === "incisor" || kind === "canine") return body;

  // A cutter lies along one direction of the biting surface, with its middle
  // above the crown.
  const middle: number = CUTTER * height;
  const cutter = (
    suffix: string,
    { reach, outer, sketches }: ICutter,
    /** Sizes of the crown along the cutter and across it. */
    [long, broad]: readonly [number, number],
    put: (along: number, across: number) => AutoMovieVector2Tuple,
  ): AutoMovieGeometryLoftAssembly.INode => part(`${name}.${suffix}`, {
    detail: cell,
    start: crown.at(middle, put(-reach * long, 0)),
    end: crown.at(middle, put(reach * long, 0)),
    rows: [-1, 0, 1].map((step: number): AutoMovieVector3Tuple[] => {
      const { half, floor } = sketches[Math.abs(step) as 0 | 1];
      return ROUND.map(
        ([across, up]: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
          crown.at(
            middle + up * (middle - floor * height),
            put(step * outer * long, across * half * broad),
          ),
      );
    }),
  });
  return {
    type: "difference", radius: RIM,
    children: [
      body,
      cutter("fossa", FOSSA, [width, depth], (along, across) => [along, across]),
      ...(kind === "molar"
        ? [cutter("groove", GROOVE, [depth, width], (along, across) => [across, along])]
        : []),
    ],
  };
}

/** What takes a hollow out of a biting surface, in shares of the crown. */
interface ICutter {
  /** Half length to the tips and to the outer sketches, of the crown's size along it. */
  readonly reach: number;
  readonly outer: number;
  /**
   * The middle and an outer sketch: the half breadth of the crown's size across, and the
   * height of the floor over the neck.
   */
  readonly sketches: readonly [ISketch, ISketch];
}
interface ISketch {
  readonly half: number;
  readonly floor: number;
}

/**
 * ESTIMATE: the fossa between the cusps, 0.15 of the height deep. Bounds: its floor
 * stays above the contacts, and its tips, at 0.5 of the width, end within the marginal
 * ridges, so it reaches no neighbour.
 */
const FOSSA: ICutter = {
  reach: 0.4,
  outer: 0.28,
  sketches: [
    { half: 0.22, floor: 0.85 },
    { half: 0.16, floor: 0.9 },
  ],
};

/**
 * ESTIMATE: the groove of a molar from cheek to tongue, 0.2 of the height deep. Bounds:
 * its floor stays above the contacts, and its tips, below 0.5 of the depth, within the
 * crown.
 */
const GROOVE: ICutter = {
  reach: 0.45,
  outer: 0.3,
  sketches: [
    { half: 0.07, floor: 0.8 },
    { half: 0.07, floor: 0.84 },
  ],
};

/** ESTIMATE: width of the rounded rim of fossa and groove, mm. */
const RIM: number = 0.3;

/**
 * Own: height of the middle of a cutter over the neck, of the crown's height. Above 1 it
 * cuts with its lower half alone, so its walls open upwards.
 */
const CUTTER: number = 1.15;

/** ESTIMATE: breadth of the root under the gum over the neck's. Nobody sees it. */
const ROOT: number = 0.9;

function part(
  name: string, sketch: AutoMovieGeometryLoftAssembly.ISketch,
): AutoMovieGeometryLoftAssembly.INode {
  return { type: "part", name, sketch };
}

/** Places round a cutter: across it and up. Derived: 0.7 is the sine of 45 degrees, rounded. */
const ROUND: readonly AutoMovieVector2Tuple[] = [
  [1, 0],
  [0.7, 0.7],
  [0, 1],
  [-0.7, 0.7],
  [-1, 0],
  [-0.7, -0.7],
  [0, -1],
  [0.7, -0.7],
];
