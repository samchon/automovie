import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../animals/wildlife/AutoMovieArchetypeInsect";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/** A standing honey bee with its wings spread level on two hinges. */
export function declareInsect(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeInsect.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInsect.Affordance,
  AutoMovieArchetypeInsect.Dimension
> {
  const { length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeInsect.Dimension, number>
  >;
  const axis: number = sumArchetypeTerms([ABDOMEN + CLEARANCE, length]);
  const head: number = sumArchetypeTerms([HEAD, length]);
  const thorax: number = sumArchetypeTerms([THORAX, length]);
  const middle: number = sumArchetypeTerms([THORAX_AT, length]);
  const leg: number = sumArchetypeTerms([LEG_RADIUS, length]);
  const parts: IAutoMovieModelElement[] = [
    { id: "head", color: DARK, shape: { type: "sphere", radius: head } },
    { id: "thorax", color: DARK, shape: { type: "sphere", radius: thorax } },
    {
      id: "abdomen",
      color: AMBER,
      shape: {
        type: "ring",
        profile: ABDOMEN_PROFILE.map(
          ([radius, z]: readonly [number, number]) => ({
            x: sumArchetypeTerms([radius, length]),
            y: sumArchetypeTerms([z, length]),
          }),
        ),
        segments: 8,
      },
    },
  ];
  const connections: IAutoMovieModelConnection[] = [
    {
      parent: {
        part: null,
        offset: { y: axis, z: sumArchetypeTerms([0.5, length]) },
      },
      child: { part: "head", align: { z: "max" } },
    },
    {
      parent: { part: null, offset: { y: axis, z: middle } },
      child: { part: "thorax" },
    },
    {
      parent: { part: null, offset: { y: axis }, turn: { x: 90 } },
      child: { part: "abdomen" },
    },
  ];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeInsect.Affordance>[] =
    [];

  for (const [side, x] of SIDES) {
    LEGS.forEach(([root, foot]: readonly [number, number], k: number): void => {
      const knee: IAutoMovieModelAnchor = {
        part: "thorax",
        offset: {
          x: sumArchetypeTerms([x * KNEE_OUT, length]),
          z: sumArchetypeTerms([(root + foot) / 2, length]),
        },
      };
      parts.push(
        {
          id: `${side}-leg-${k}-femur`,
          color: DARK,
          shape: {
            type: "strut",
            radius: leg,
            from: {
              part: "thorax",
              offset: {
                x: sumArchetypeTerms([x * HIP_OUT, length]),
                y: sumArchetypeTerms([-HIP_DOWN, length]),
                z: sumArchetypeTerms([root, length]),
              },
            },
            to: knee,
          },
        },
        {
          id: `${side}-leg-${k}-tibia`,
          color: DARK,
          shape: {
            type: "strut",
            radius: leg,
            from: knee,
            to: {
              part: null,
              offset: {
                x: sumArchetypeTerms([x * FOOT_OUT, length]),
                z: sumArchetypeTerms([1, middle], [foot, length]),
              },
            },
          },
        },
      );
    });
    parts.push({
      id: `${side}-antenna`,
      color: DARK,
      shape: {
        type: "strut",
        radius: sumArchetypeTerms([ANTENNA_RADIUS, length]),
        from: {
          part: "head",
          offset: {
            x: sumArchetypeTerms([x * ANTENNA_ROOT, length]),
            y: sumArchetypeTerms([ANTENNA_ROOT, length]),
            z: sumArchetypeTerms([0.5, head]),
          },
        },
        to: {
          part: null,
          offset: {
            x: sumArchetypeTerms([x * ANTENNA_TIP[0], length]),
            y: sumArchetypeTerms([1, axis], [ANTENNA_TIP[1], length]),
            z: sumArchetypeTerms([ANTENNA_TIP[2], length]),
          },
        },
      },
    });
  }

  // The outlines run out from the root along X and ahead along Y.
  const fore: number = sumArchetypeTerms([FOREWING, length]);
  const chord: number = sumArchetypeTerms([CHORD, fore]);
  const hind: number = sumArchetypeTerms([HINDWING, fore]);
  const hindChord: number = sumArchetypeTerms([HIND_CHORD, chord]);
  const thickness: number = sumArchetypeTerms([WING_THICKNESS, length]);
  const trail: number = sumArchetypeTerms([-TRAIL, chord]);
  const hindTrail: number = sumArchetypeTerms([1, trail], [-1, hindChord]);
  for (const [side, x] of SIDES) {
    const root = {
      x: sumArchetypeTerms([x * WING_INSET, length]),
      y: sumArchetypeTerms([WING_HEIGHT, thorax]),
      z: sumArchetypeTerms([WING_ROOT, length]),
    } as const;
    parts.push(
      {
        id: `${side}-forewing`,
        color: WING,
        opacity: WING_OPACITY,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: sumArchetypeTerms([LEAD, chord]) },
            {
              x: sumArchetypeTerms([x, fore]),
              y: sumArchetypeTerms([TIP_LEAD, chord]),
            },
            {
              x: sumArchetypeTerms([x * TIP_BACK, fore]),
              y: sumArchetypeTerms([-TIP_TRAIL, chord]),
            },
            { x: 0, y: trail },
          ],
          holes: [],
          depth: thickness,
        },
      },
      {
        id: `${side}-hindwing`,
        color: WING,
        opacity: WING_OPACITY,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: trail },
            {
              x: sumArchetypeTerms([x, hind]),
              y: sumArchetypeTerms([1, trail], [-TIP_LEAD, hindChord]),
            },
            { x: sumArchetypeTerms([x * TIP_BACK, hind]), y: hindTrail },
            { x: 0, y: hindTrail },
          ],
          holes: [],
          depth: thickness,
        },
      },
    );
    connections.push(
      {
        parent: {
          part: "thorax",
          offset: {
            ...root,
            y: sumArchetypeTerms([1, root.y], [-0.5, thickness]),
          },
          turn: { x: 90 },
        },
        child: { part: `${side}-forewing` },
      },
      {
        // The hindwing hooks under the forewing.
        parent: { part: `${side}-forewing`, align: { z: "max" } },
        child: { part: `${side}-hindwing`, align: { z: "min" } },
      },
    );
    joints.push({
      id: `${side}Wing`,
      kind: "hinge",
      at: {
        part: "thorax",
        offset: root,
        facing: { out: { x: 0, y: x, z: 0 }, along: { x, y: 0, z: 0 } },
      },
      travel: FOLD,
      reverse: STROKE / 2,
      carries: [`${side}-forewing`, `${side}-hindwing`],
    });
  }
  return {
    id,
    name: "insect",
    dimensions,
    parts,
    connections,
    joints,
    physics: { mass, material: "skin", acoustic: "soft" },
  };
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/**
 * Degrees the wings sweep at the root: a quarter-turn back folds them over
 * the abdomen at rest, and the stroke spans 90 degrees about mid-stroke, a
 * hovering honey bee's amplitude (Altshuler et al. 2005, PNAS 102:18213,
 * DOI 10.1073/pnas.0506590102).
 */
const FOLD: number = 90;

/** See `FOLD`. */
const STROKE: number = 90;

/**
 * Shares of the body length, provisional, read off a worker's outline: the
 * abdomen's greatest radius and its clearance over the ground standing, the
 * head's and thorax's radii, and the thorax's centre ahead of the middle.
 */
const ABDOMEN: number = 0.17;

/** See `ABDOMEN`. */
const CLEARANCE: number = 0.1;

/** See `ABDOMEN`. */
const HEAD: number = 0.13;

/** See `ABDOMEN`. */
const THORAX: number = 0.16;

/** See `ABDOMEN`. */
const THORAX_AT: number = 0.16;

/**
 * The abdomen's outline, provisional, as shares of the body length: the radius
 * at each place ahead of the body's middle, from the sting to the waist.
 */
const ABDOMEN_PROFILE: readonly (readonly [number, number])[] = [
  [0, -0.5],
  [0.03, -0.5],
  [ABDOMEN, -0.18],
  [0.11, 0.02],
  [0, 0.02],
];

/**
 * The legs, provisional, as shares of the body length: each pair's hip and
 * foot along the body from the thorax's centre, fore to hind, and the hips',
 * knees' and feet's spread from the midline, the hips' drop under the axis
 * and a leg's radius.
 */
const LEGS: readonly (readonly [number, number])[] = [
  [0.07, 0.22],
  [0, 0.02],
  [-0.07, -0.3],
];

/** See `LEGS`. */
const HIP_OUT: number = 0.06;

/** See `LEGS`. */
const HIP_DOWN: number = 0.1;

/** See `LEGS`. */
const KNEE_OUT: number = 0.22;

/** See `LEGS`. */
const FOOT_OUT: number = 0.32;

/** See `LEGS`. */
const LEG_RADIUS: number = 0.012;

/**
 * The antennae, provisional, as shares of the body length: the root's offset
 * from the head's centre line, the tip's place across, up and along, and the
 * radius.
 */
const ANTENNA_ROOT: number = 0.04;

/** See `ANTENNA_ROOT`. */
const ANTENNA_TIP = [0.12, 0.25, 0.62] as const;

/** See `ANTENNA_ROOT`. */
const ANTENNA_RADIUS: number = 0.008;

/**
 * The wings, provisional: the forewing's length as a share of the body's,
 * the hindwing's as a share of the forewing's, the chords as shares of the
 * forewing's length and of its chord, the outline's corners as shares of the
 * chord and span, the root's place on the thorax, the plate's thickness as
 * a share of the body length and its opacity.
 */
const FOREWING: number = 0.75;

/** See `FOREWING`. */
const HINDWING: number = 0.7;

/** See `FOREWING`. */
const CHORD: number = 0.3;

/** See `FOREWING`. */
const HIND_CHORD: number = 0.6;

/** See `FOREWING`. */
const LEAD: number = 0.3;

/** See `FOREWING`. */
const TRAIL: number = 0.5;

/** See `FOREWING`. */
const TIP_LEAD: number = 0.05;

/** See `FOREWING`. */
const TIP_TRAIL: number = 0.35;

/** See `FOREWING`. */
const TIP_BACK: number = 0.9;

/** See `FOREWING`. */
const WING_INSET: number = 0.08;

/** See `FOREWING`. */
const WING_ROOT: number = 0.04;

/** See `FOREWING`. */
const WING_HEIGHT: number = 0.8;

/** See `FOREWING`. */
const WING_THICKNESS: number = 0.004;

/** See `FOREWING`. */
const WING_OPACITY: number = 0.35;

/** Colours: a worker's dark head, thorax and legs, amber abdomen and clear wings. */
const DARK: string = "#3a2a1c";

/** See `DARK`. */
const AMBER: string = "#b8862f";

/** See `DARK`. */
const WING: string = "#dfe9ee";
