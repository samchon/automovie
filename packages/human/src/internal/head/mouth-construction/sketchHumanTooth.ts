import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Draw one tooth as a loft through its crown sketches, in millimetres.
 *
 * The sketches run on under the gum, narrowed to nine tenths of the neck, and
 * close inside it. A premolar or molar loses a fossa between its cusps, and a
 * molar also a groove from cheek to tongue.
 *
 * ESTIMATE. The fossa reaches 0.15 of the crown's height below its top and the
 * groove 0.2. They make the biting surface readable when the mouth opens.
 * Bounds: both stay above the contacts, and the fossa ends within the marginal
 * ridges, so neither reaches a neighbour.
 *
 * Derived: three cells lie across the last sketch. Every ball as wide as the
 * diagonal of a cubic lattice's cell holds a lattice point. A ball of
 * sqrt(3) / 3 = 0.58 of the edge's thickness therefore does, so the mesh cannot
 * lose the edge of an incisor and stops short of its tip by less than that.
 *
 * @reference J. H. Conway and N. J. A. Sloane, Sphere Packings, Lattices and
 *   Groups, Springer, chapter 4: the covering radius of the cubic lattice.
 */
export function sketchHumanTooth(
  tooth: IAutoMovieHumanToothPlacement,
): AutoMovieGeometryLoftAssembly.INode {
  const { name, crown: { kind, width, depth, height } } = tooth;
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
    detail: Math.min(DETAIL, (Math.max(...fronts) - Math.min(...fronts)) / 3),
    start: crown.at(-HUMAN_MOUTH_PRIOR_GINGIVA / 2, [0, 0]),
    end: crown.tip,
    rows: [
      row(-HUMAN_MOUTH_PRIOR_GINGIVA / 4, crown.rows[0]!.outline, 0.9),
      ...crown.rows.map(({ above, outline }): AutoMovieVector3Tuple[] => row(above, outline, 1)),
    ],
  });
  if (kind === "incisor" || kind === "canine") return body;

  // A cutter lies along one direction of the biting surface, with its middle
  // above the crown.
  const middle: number = 1.15 * height;
  const cutter = (
    suffix: string,
    /** Half length to the tips and to the outer sketches. */
    [reach, outer]: readonly [number, number],
    /** Half breadth and floor, a share of the height, of a middle and an outer sketch. */
    sketches: readonly [half: number, floor: number][],
    put: (along: number, across: number) => AutoMovieVector2Tuple,
  ): AutoMovieGeometryLoftAssembly.INode => part(`${name}.${suffix}`, {
    detail: DETAIL,
    start: crown.at(middle, put(-reach, 0)),
    end: crown.at(middle, put(reach, 0)),
    rows: [-1, 0, 1].map((step: number): AutoMovieVector3Tuple[] => {
      const [half, floor]: [number, number] = sketches[Math.abs(step)]!;
      return ROUND.map(
        ([across, up]: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
          crown.at(
            middle + up * (middle - floor * height),
            put(step * outer, across * half),
          ),
      );
    }),
  });
  return {
    type: "difference", radius: 0.3,
    children: [
      body,
      cutter("fossa", [0.4 * width, 0.28 * width], [[0.22 * depth, 0.85], [0.16 * depth, 0.9]],
        (along, across) => [along, across]),
      ...(kind === "molar" ? [
        cutter("groove", [0.45 * depth, 0.3 * depth], [[0.07 * width, 0.8], [0.07 * width, 0.84]],
          (along, across) => [across, along]),
      ] : []),
    ],
  };
}

function part(
  name: string, sketch: AutoMovieGeometryLoftAssembly.ISketch,
): AutoMovieGeometryLoftAssembly.INode {
  return { type: "part", name, sketch, mirrored: false };
}

/** Largest finest cells of a tooth, mm: under half of the molar groove's breadth. */
const DETAIL: number = 0.6;

/** Places round a cutter: across it and up. */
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
