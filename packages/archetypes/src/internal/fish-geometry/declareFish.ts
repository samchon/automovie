import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLaw,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../animals/aquatic/AutoMovieArchetypeFish";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { FISH_SEGMENTS } from "./FISH_SEGMENTS";

/**
 * A straight trout: a chain of eight-sided links, each on a hinge at its joint
 * with the link ahead, with the fins on the links under them.
 */
export function declareFish(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeFish.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFish.Affordance,
  AutoMovieArchetypeFish.Dimension
> {
  const { length } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFish.DrawnDimension, number>
  >;
  const step: number = sumArchetypeTerms([PEDUNCLE / FISH_SEGMENTS, length]);
  const axis: number = sumArchetypeTerms([DEPTH / 2, length]);
  const depths: readonly number[] = PROFILE.map((share: number): number =>
    sumArchetypeTerms([share, axis]),
  );
  const widths: readonly number[] = PROFILE.map((share: number): number =>
    sumArchetypeTerms([(share * WIDTH) / 2, length]),
  );
  const thickness: number = sumArchetypeTerms([FIN_THICKNESS, length]);
  const section = (k: number, z: number): IAutoMovieVector3[] =>
    OCTAGON.map(
      ([x, y]: readonly [number, number]): IAutoMovieVector3 => ({
        x: sumArchetypeTerms([x, widths[k]!]),
        y: sumArchetypeTerms([y, depths[k]!]),
        z,
      }),
    );

  const parts: IAutoMovieModelElement[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeFish.Affordance>[] = [];
  for (let i: number = 0; i < FISH_SEGMENTS; i++) {
    parts.push({
      id: `segment-${i}`,
      color: i === 0 ? HEAD : FLANK,
      shape: {
        type: "loft",
        outer: [
          section(i, 0),
          section(i + 1, sumArchetypeTerms([-1, step])),
        ],
      },
    });
    if (i === 0) {
      connections.push({
        parent: { part: null, offset: { y: axis } },
        child: { part: "segment-0" },
      });
      continue;
    }
    const ahead = { part: `segment-${i - 1}`, align: { z: "min" } } as const;
    connections.push({ parent: ahead, child: { part: `segment-${i}` } });
    joints.push({
      id: `segment${i}`,
      kind: "hinge",
      at: {
        ...ahead,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: BEND,
      reverse: BEND,
      carries: [
        `segment-${i}`,
        ...(i === DORSAL ? ["dorsal-fin"] : []),
        ...(i === FISH_SEGMENTS - 1 ? ["caudal-fin"] : []),
      ],
    });
  }

  // The median fins' outlines run back from their roots and up.
  const peduncle: number = depths[FISH_SEGMENTS]!;
  const tail: number = sumArchetypeTerms([1 - PEDUNCLE, length]);
  const spread: number = sumArchetypeTerms([CAUDAL_SPREAD / 2, length]);
  parts.push(
    {
      id: "dorsal-fin",
      color: FIN,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: depths[DORSAL]! },
          { x: step, y: depths[DORSAL + 1]! },
          {
            x: sumArchetypeTerms([0.3, step]),
            y: sumArchetypeTerms([1, depths[DORSAL]!], [FIN_HEIGHT, length]),
          },
        ],
        holes: [],
        depth: thickness,
      },
    },
    {
      id: "caudal-fin",
      color: FIN,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: sumArchetypeTerms([-1, peduncle]) },
          { x: tail, y: sumArchetypeTerms([-1, spread]) },
          { x: tail, y: spread },
          { x: 0, y: peduncle },
        ],
        holes: [],
        depth: thickness,
      },
    },
  );
  connections.push(
    {
      parent: { part: `segment-${DORSAL}`, turn: { y: 90 } },
      child: { part: "dorsal-fin" },
    },
    {
      parent: {
        part: `segment-${FISH_SEGMENTS - 1}`,
        align: { z: "min" },
        turn: { y: 90 },
      },
      child: { part: "caudal-fin" },
    },
  );

  // The pectoral fins lie behind the gills, on the head.
  const pectoral: number = sumArchetypeTerms([PECTORAL, length]);
  const down: number = sumArchetypeTerms([-0.5, depths[1]!]);
  for (const [side, x] of SIDES) {
    const out: number = sumArchetypeTerms([x, pectoral]);
    parts.push({
      id: `${side}-pectoral-fin`,
      color: FIN,
      shape: {
        type: "loft",
        outer: [
          pectoralFace(out, down, pectoral, 0),
          pectoralFace(out, down, pectoral, thickness),
        ],
      },
    });
    connections.push({
      parent: {
        part: "segment-0",
        align: { z: "min" },
        offset: { x: sumArchetypeTerms([x, widths[1]!]), y: down },
      },
      child: { part: `${side}-pectoral-fin` },
    });
  }

  const mass: number = AutoMovieCoreModelCompiler.derive(WEIGHT, { length });
  return {
    id,
    name: "fish",
    dimensions,
    derived: { mass },
    parts,
    connections,
    joints,
    physics: { mass, material: "skin", acoustic: "soft" },
  };
}

/** A pectoral fin's root along the body and its tip, out and down, at a height. */
function pectoralFace(
  out: number,
  down: number,
  back: number,
  y: number,
): IAutoMovieVector3[] {
  const aft: number = sumArchetypeTerms([-1, back]);
  return [
    { x: 0, y, z: 0 },
    { x: 0, y, z: aft },
    { x: out, y: sumArchetypeTerms([1, y], [1, down]), z: aft },
  ];
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** The corners of a link's eight-sided section, of its half-width and half-depth. */
const OCTAGON: readonly (readonly [number, number])[] = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
];

/**
 * The body's depth and width at each joint from the snout to the caudal
 * peduncle, of their greatest: a narrow snout, the deepest body a third of the
 * way back, and the peduncle narrowing to the tail. Provisional shares read
 * off a trout's outline; no measurement supports them.
 */
const PROFILE: readonly number[] = [
  0.3,
  0.3 + 1 / 3,
  0.3 + 2 / 3,
  0.85,
  0.85 - 1 / 6,
  0.85 - 1 / 3,
  0.35,
];

/**
 * FishBase's Bayesian length-weight relation for Oncorhynchus mykiss, `W = a
 * L^b` with `W` in grams and `L` total length in centimetres: a 0.00933, b
 * 3.03 (https://fishbase.se/summary/239). The factor gives kilograms and `per`
 * reads the length in centimetres.
 */
const WEIGHT: IAutoMovieModelLaw<"length"> = {
  terms: [
    {
      factor: 0.00933 / 1000,
      powers: { length: { power: 3.03, per: 0.01 } },
    },
  ],
};

/**
 * Shares of the total length, provisional, read off a trout's outline: the
 * caudal peduncle's distance from the snout, the body's greatest depth and
 * width, the caudal fin's spread, the dorsal fin's height, a pectoral fin's
 * length and a fin's thickness.
 */
const PEDUNCLE: number = 0.85;

/** See `PEDUNCLE`. */
const DEPTH: number = 0.22;

/** See `PEDUNCLE`. */
const WIDTH: number = 0.12;

/** See `PEDUNCLE`. */
const CAUDAL_SPREAD: number = 0.24;

/** See `PEDUNCLE`. */
const FIN_HEIGHT: number = 0.08;

/** See `PEDUNCLE`. */
const PECTORAL: number = 0.08;

/** See `PEDUNCLE`. */
const FIN_THICKNESS: number = 0.006;

/** The link under the dorsal fin, which starts a third of the way back, provisional. */
const DORSAL: number = 2;

/**
 * Degrees each hinge bends either way; the five hinges bent this far curl the
 * body past a half turn, as a startled fish's C-start does.
 */
const BEND: number = 45;

/** Colours: a rainbow trout's olive head and back, silver flank and fins. */
const HEAD: string = "#6f7a52";

/** See `HEAD`. */
const FLANK: string = "#a7a98f";

/** See `HEAD`. */
const FIN: string = "#8b7f6a";
