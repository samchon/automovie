import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { scaled } from "../authored-measures/scaled";

type Dim = AutoMovieArchetypeInsect.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

/** A standing honey bee with its wings spread level on two hinges. */
export function declareInsect(
  draw: IAutoMovieModelDraw<Dim>,
  params: AutoMovieArchetypeInsect.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeInsect.Affordance, Dim> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const scale = (factor: number): Bind<number> => scaled(factor, length);
  const axis: Bind<number> = scale(ABDOMEN + CLEARANCE);
  const head: Bind<number> = scale(HEAD);
  const thorax: Bind<number> = scale(THORAX);
  const middle: Bind<number> = scale(THORAX_AT);
  const leg: Bind<number> = scale(LEG_RADIUS);
  const parts: Bind<IAutoMovieModelElement>[] = [
    { id: "head", color: DARK, shape: { type: "sphere", radius: head } },
    { id: "thorax", color: DARK, shape: { type: "sphere", radius: thorax } },
    {
      id: "abdomen",
      color: AMBER,
      shape: {
        type: "ring",
        profile: ABDOMEN_PROFILE.map(
          ([radius, z]: readonly [number, number]) => ({
            x: scale(radius),
            y: scale(z),
          }),
        ),
        segments: 8,
      },
    },
  ];
  const connections: Bind<IAutoMovieModelConnection>[] = [
    {
      parent: {
        part: null,
        offset: { y: axis, z: scale(0.5) },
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
  const joints: Bind<IAutoMovieModelJoint<AutoMovieArchetypeInsect.Affordance>>[] =
    [];

  for (const [side, x] of SIDES) {
    LEGS.forEach(([root, foot]: readonly [number, number], k: number): void => {
      const knee: Bind<IAutoMovieModelAnchor> = {
        part: "thorax",
        offset: {
          x: scale(x * KNEE_OUT),
          z: scale((root + foot) / 2),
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
                x: scale(x * HIP_OUT),
                y: scale(-HIP_DOWN),
                z: scale(root),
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
                x: scale(x * FOOT_OUT),
                z: scale(THORAX_AT + foot),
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
        radius: scale(ANTENNA_RADIUS),
        from: {
          part: "head",
          offset: {
            x: scale(x * ANTENNA_ROOT),
            y: scale(ANTENNA_ROOT),
            z: scale(0.5 * HEAD),
          },
        },
        to: {
          part: null,
          offset: {
            x: scale(x * ANTENNA_TIP[0]),
            y: scale(ABDOMEN + CLEARANCE + ANTENNA_TIP[1]),
            z: scale(ANTENNA_TIP[2]),
          },
        },
      },
    });
  }

  // The outlines run out from the root along X and ahead along Y.
  const chordFactor: number = CHORD * FOREWING;
  const hindFactor: number = HINDWING * FOREWING;
  const hindChordFactor: number = HIND_CHORD * chordFactor;
  const trailFactor: number = -TRAIL * chordFactor;
  const hindTrailFactor: number = trailFactor - hindChordFactor;
  const thickness: Bind<number> = scale(WING_THICKNESS);
  for (const [side, x] of SIDES) {
    const rootYFactor: number = WING_HEIGHT * THORAX;
    const root = {
      x: scale(x * WING_INSET),
      y: scale(rootYFactor),
      z: scale(WING_ROOT),
    } as const;
    parts.push(
      {
        id: `${side}-forewing`,
        color: WING,
        opacity: WING_OPACITY,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: scale(LEAD * chordFactor) },
            { x: scale(x * FOREWING), y: scale(TIP_LEAD * chordFactor) },
            {
              x: scale(x * TIP_BACK * FOREWING),
              y: scale(-TIP_TRAIL * chordFactor),
            },
            { x: 0, y: scale(trailFactor) },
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
            { x: 0, y: scale(trailFactor) },
            {
              x: scale(x * hindFactor),
              y: scale(trailFactor - TIP_LEAD * hindChordFactor),
            },
            {
              x: scale(x * TIP_BACK * hindFactor),
              y: scale(hindTrailFactor),
            },
            { x: 0, y: scale(hindTrailFactor) },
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
            x: root.x,
            y: scale(rootYFactor - 0.5 * WING_THICKNESS),
            z: root.z,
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
    type: "model",
    location: params.location,
    id: params.id ?? "insect",
    name: "insect",
    draw,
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
 * Authored silhouette shares of body length: abdomen radius and clearance,
 * head and thorax radii, and thorax offset ahead of the middle.
 */
const ABDOMEN: number = 0.17;
const CLEARANCE: number = 0.1;
const HEAD: number = 0.13;
const THORAX: number = 0.16;
const THORAX_AT: number = 0.16;

const ABDOMEN_PROFILE: readonly (readonly [number, number])[] = [
  [0, -0.5],
  [0.03, -0.5],
  [ABDOMEN, -0.18],
  [0.11, 0.02],
  [0, 0.02],
];

const LEGS: readonly (readonly [number, number])[] = [
  [0.07, 0.22],
  [0, 0.02],
  [-0.07, -0.3],
];

const HIP_OUT: number = 0.06;
const HIP_DOWN: number = 0.1;
const KNEE_OUT: number = 0.22;
const FOOT_OUT: number = 0.32;
const LEG_RADIUS: number = 0.012;

const ANTENNA_ROOT: number = 0.04;
const ANTENNA_TIP = [0.12, 0.25, 0.62] as const;
const ANTENNA_RADIUS: number = 0.008;

const FOREWING: number = 0.75;
const HINDWING: number = 0.7;
const CHORD: number = 0.3;
const HIND_CHORD: number = 0.6;
const LEAD: number = 0.3;
const TRAIL: number = 0.5;
const TIP_LEAD: number = 0.05;
const TIP_TRAIL: number = 0.35;
const TIP_BACK: number = 0.9;
const WING_INSET: number = 0.08;
const WING_ROOT: number = 0.04;
const WING_HEIGHT: number = 0.8;
const WING_THICKNESS: number = 0.004;
const WING_OPACITY: number = 0.35;

const DARK: string = "#3a2a1c";
const AMBER: string = "#b8862f";
const WING: string = "#dfe9ee";
