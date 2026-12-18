import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../animals/wildlife/AutoMovieArchetypeBird";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { BIRD_BANDS } from "./BIRD_BANDS";

/**
 * A standing pigeon with its wings spread level on four hinges. Each leg has
 * three free ball joints and a sole under the base of its toes.
 */
export function declareBird(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBird.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBird.Affordance,
  AutoMovieArchetypeBird.Dimension
> {
  const { length, span, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBird.Dimension, number>
  >;
  const { minimum, maximum } = BIRD_BANDS.length;

  // The bones are Johnston's at the middle of the length band.
  const scale: number = sumArchetypeTerms([2 / (minimum + maximum), length]);
  const arm: number = sumArchetypeTerms([HUMERUS + ULNA, scale]);
  const tibiotarsus: number = sumArchetypeTerms([TIBIOTARSUS, scale]);
  const tarsus: number = sumArchetypeTerms([TARSOMETATARSUS, scale]);

  const radius: number = sumArchetypeTerms([TRUNK_RADIUS, length]);
  const reach: number = sumArchetypeTerms([TRUNK_REACH, length]);
  const head: number = sumArchetypeTerms([HEAD_RADIUS, length]);
  const ahead: number = sumArchetypeTerms(
    [NECK_REACH + BILL, length],
    [1, head],
  );

  const chord: number = sumArchetypeTerms([1 / ASPECT_RATIO, span]);
  const armChord: number = sumArchetypeTerms([ARM_CHORD, chord]);
  const lead: number = sumArchetypeTerms([LEAD_SHARE, armChord]);
  const thickness: number = sumArchetypeTerms([WING_THICKNESS, length]);
  // What half the span leaves beyond the shoulder and the arm.
  const hand: number = sumArchetypeTerms(
    [0.5, span],
    [-SHOULDER_INSET, radius],
    [-1, arm],
  );
  const leg: number = sumArchetypeTerms([LEG_RADIUS, length]);

  const parts: IAutoMovieModelElement[] = [
    {
      id: "trunk",
      color: PLUMAGE,
      shape: {
        type: "cylinder",
        radius,
        height: sumArchetypeTerms([2, reach]),
      },
    },
    { id: "breast", color: PLUMAGE, shape: { type: "sphere", radius } },
    { id: "rump", color: PLUMAGE, shape: { type: "sphere", radius } },
    {
      id: "neck",
      color: HOOD,
      shape: {
        type: "strut",
        radius: sumArchetypeTerms([NECK_RADIUS, length]),
        from: {
          part: "breast",
          axes: "model",
          offset: { y: sumArchetypeTerms([0.5, radius]) },
        },
        to: { part: "head" },
      },
    },
    { id: "head", color: HOOD, shape: { type: "sphere", radius: head } },
    {
      id: "bill",
      color: HORN,
      shape: {
        type: "strut",
        radius: sumArchetypeTerms([BILL_RADIUS, length]),
        from: {
          part: "head",
          axes: "model",
          offset: { z: sumArchetypeTerms([0.8, head]) },
        },
        to: {
          part: "head",
          axes: "model",
          offset: { z: sumArchetypeTerms([1, head], [BILL, length]) },
        },
      },
    },
    {
      id: "tail",
      color: PLUMAGE,
      shape: {
        type: "box",
        width: sumArchetypeTerms([TAIL_WIDTH, length]),
        height: thickness,
        // The tail ends where the bill's tip lies one length ahead.
        depth: sumArchetypeTerms(
          [1, length],
          [-1, ahead],
          [-2, reach],
          [-0.5, radius],
        ),
      },
    },
  ];
  const breast: IAutoMovieModelAnchor = { part: "trunk", align: { y: "max" } };
  const rump: IAutoMovieModelAnchor = { part: "trunk", align: { y: "min" } };
  const connections: IAutoMovieModelConnection[] = [
    { parent: { part: null, turn: { x: 90 } }, child: { part: "trunk" } },
    { parent: breast, child: { part: "breast" } },
    { parent: rump, child: { part: "rump" } },
    {
      parent: {
        ...breast,
        axes: "model",
        offset: {
          y: sumArchetypeTerms([1, radius], [NECK_RISE, length]),
          z: sumArchetypeTerms([NECK_REACH, length]),
        },
      },
      child: { part: "head" },
    },
    {
      parent: {
        ...rump,
        axes: "model",
        offset: { z: sumArchetypeTerms([-0.5, radius]) },
      },
      child: { part: "tail", align: { z: "max" } },
    },
  ];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeBird.Affordance>[] = [];
  const effectors: NonNullable<
    IAutoMovieModelDeclaration["entity"]
  >["effectors"][number][] = [];

  for (const [side, x, inner, outer] of SIDES) {
    const tibia: string = `${side}-tibiotarsus`;
    const shank: string = `${side}-tarsometatarsus`;
    const toes: string = `${side}-toes`;
    const footprint: number = sumArchetypeTerms([x * LEG_INSET, radius]);
    const belly: IAutoMovieModelAnchor = {
      part: "trunk",
      axes: "model",
      offset: { x: footprint, y: sumArchetypeTerms([-1, radius]) },
    };
    parts.push(
      {
        id: tibia,
        color: SKIN,
        shape: {
          type: "strut",
          radius: leg,
          // Half the tibiotarsus shows below the belly, above the bare tarsus.
          from: {
            ...belly,
            turn: { x: TIBIA_SLOPE },
            reach: { y: sumArchetypeTerms([0.5, tibiotarsus]) },
          },
          to: {
            ...belly,
            turn: { x: TIBIA_SLOPE },
            reach: { y: sumArchetypeTerms([-0.5, tibiotarsus]) },
          },
        },
      },
      {
        id: shank,
        color: SKIN,
        shape: {
          type: "strut",
          radius: leg,
          from: {
            part: tibia,
            align: { y: "max" },
            axes: "model",
            turn: { x: -TARSUS_SLOPE },
            reach: { y: sumArchetypeTerms([-1, tarsus]) },
          },
          to: { part: tibia, align: { y: "max" } },
        },
      },
      {
        id: toes,
        color: SKIN,
        shape: {
          type: "box",
          width: sumArchetypeTerms([2, leg]),
          height: leg,
          depth: sumArchetypeTerms([MIDDLE_TOE, scale]),
        },
      },
    );
    connections.push({
      parent: { part: shank, align: { y: "min" }, axes: "model" },
      child: { part: toes, align: { y: "max", z: "min" } },
    });
    const lateral = { x: 1, y: 0, z: 0 } as const;
    joints.push(
      {
        id: `${side}Knee`,
        kind: "ball",
        at: { part: tibia, align: { y: "min" } },
        lateral,
        rides: null,
        carries: [tibia],
      },
      {
        id: `${side}Hock`,
        kind: "ball",
        at: { part: tibia, align: { y: "max" } },
        lateral,
        carries: [shank],
      },
      {
        id: `${side}Foot`,
        kind: "ball",
        at: { part: shank, align: { y: "min" } },
        lateral,
        carries: [toes],
      },
    );
    effectors.push({
      id: `${side}Foot`,
      kind: "foot",
      side,
      at: {
        part: toes,
        align: { y: "min", z: "min" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: lateral },
      },
      chain: [`${side}Knee`, `${side}Hock`, `${side}Foot`],
    });

    const armWing: string = `${side}-arm-wing`;
    const handWing: string = `${side}-hand-wing`;
    const shoulder = {
      part: "trunk",
      axes: "model",
      offset: {
        x: sumArchetypeTerms([x * SHOULDER_INSET, radius]),
        y: sumArchetypeTerms([0.5, radius]),
        z: sumArchetypeTerms([SHOULDER_AHEAD, length]),
      },
    } as const;
    const out = { x, y: 0, z: 0 };
    parts.push(
      {
        id: armWing,
        color: PLUMAGE,
        shape: { type: "box", width: arm, height: thickness, depth: armChord },
      },
      {
        id: handWing,
        color: PRIMARIES,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: lead },
            { x: sumArchetypeTerms([x, hand]), y: 0 },
            {
              x: sumArchetypeTerms([x, hand]),
              y: sumArchetypeTerms([-TIP_CHORD, chord]),
            },
            { x: 0, y: sumArchetypeTerms([1, lead], [-1, armChord]) },
          ],
          holes: [],
          depth: thickness,
        },
      },
    );
    connections.push(
      {
        parent: {
          ...shoulder,
          reach: { z: lead },
        },
        child: { part: armWing, align: { x: inner, z: "max" } },
      },
      {
        // One thickness under the arm wing, as the primaries tuck beneath the secondaries: a swept hand slides under the arm.
        parent: {
          part: armWing,
          align: { x: outer, z: "max" },
          offset: {
            y: sumArchetypeTerms([-1, thickness]),
            z: sumArchetypeTerms([-1, lead]),
          },
          turn: { x: 90 },
        },
        child: { part: handWing },
      },
    );
    joints.push(
      {
        id: `${side}Shoulder`,
        kind: "hinge",
        at: { ...shoulder, facing: { out: { x: 0, y: 0, z: x }, along: out } },
        travel: STROKE,
        reverse: STROKE,
        carries: [armWing],
      },
      {
        id: `${side}Wrist`,
        kind: "hinge",
        at: {
          part: armWing,
          align: { x: outer, z: "max" },
          offset: { z: sumArchetypeTerms([-1, lead]) },
          facing: { out: { x: 0, y: x, z: 0 }, along: out },
        },
        travel: TUCK,
        carries: [handWing],
      },
    );
  }
  return {
    id,
    name: "bird",
    dimensions,
    stands: true,
    parts,
    connections,
    joints,
    entity: { effectors },
    physics: { mass, material: "skin", acoustic: "soft" },
  };
}

/** Each side, its sense along X and the ends of its arm wing. */
const SIDES = [
  ["left", 1, "min", "max"],
  ["right", -1, "max", "min"],
] as const;

/**
 * Mean adult male rock pigeon bone lengths, metres: Johnston (1990), Variation
 * in size and shape in pigeons, Columba livia, Wilson Bulletin 102:213-225,
 * table 2 (105 males)
 * (https://sora.unm.edu/sites/default/files/journals/wilson/v102n02/p0213-p0225.pdf).
 */
const HUMERUS: number = 0.0454;

/** See `HUMERUS`. */
const ULNA: number = 0.0549;

/** See `HUMERUS`. */
const TIBIOTARSUS: number = 0.0581;

/** See `HUMERUS`. */
const TARSOMETATARSUS: number = 0.0317;

/**
 * Middle toe, metres. The midpoint of the two Archangel pigeons in Cole
 * and Hollander (1950), The American Naturalist 84:275-307, table IV
 * (https://www.jstor.org/stable/2458113).
 */
const MIDDLE_TOE: number = 0.029;

/**
 * The authored standing silhouette's tarsus angle from vertical, degrees.
 * The ankle sits behind the toe, with the concealed knee ahead of the ankle.
 */
const TARSUS_SLOPE: number = 22.5;

/** The corresponding tibiotarsus angle of the standing silhouette. */
const TIBIA_SLOPE: number = 30;

/**
 * The rock pigeon's aspect ratio, span squared over wing area: 0.647 m and
 * 0.064 m^2 in Pennycuick (1990), Predicting wingbeat frequency and
 * wavelength of birds, J. Exp. Biol. 150:171-185 (DOI
 * 10.1242/jeb.150.1.171).
 */
const ASPECT_RATIO: number = (0.647 * 0.647) / 0.064;

/**
 * Drawing shares of the length, read off a standing pigeon's side profile;
 * provisional, no measurement supports them: the trunk's radius and the
 * half-length between its end balls, the neck's rise and reach ahead of the
 * breast, the head's radius and the bill's reach beyond it, the tail's width,
 * the wing's thickness and the shoulder's place ahead of the trunk's middle.
 */
const TRUNK_RADIUS: number = 0.1;

/** See `TRUNK_RADIUS`. */
const TRUNK_REACH: number = 0.21;

/** See `TRUNK_RADIUS`. */
const NECK_RISE: number = 0.1;

/** See `TRUNK_RADIUS`. */
const NECK_REACH: number = 0.08;

/** See `TRUNK_RADIUS`. */
const NECK_RADIUS: number = 0.045;

/** See `TRUNK_RADIUS`. */
const HEAD_RADIUS: number = 0.07;

/** See `TRUNK_RADIUS`. */
const BILL: number = 0.07;

/** See `TRUNK_RADIUS`. */
const BILL_RADIUS: number = 0.012;

/** See `TRUNK_RADIUS`. */
const TAIL_WIDTH: number = 0.22;

/** See `TRUNK_RADIUS`. */
const WING_THICKNESS: number = 0.012;

/** See `TRUNK_RADIUS`. */
const SHOULDER_AHEAD: number = 0.12;

/** See `TRUNK_RADIUS`. */
const LEG_RADIUS: number = 0.012;

/**
 * Shares of the trunk's radius, provisional: the shoulder's and the leg's
 * distance from the midline.
 */
const SHOULDER_INSET: number = 0.7;

/** See `SHOULDER_INSET`. */
const LEG_INSET: number = 0.25;

/**
 * Shares of the mean chord, provisional: the arm wing's chord, the tip's, and
 * the share of the arm's chord ahead of the bone line.
 */
const ARM_CHORD: number = 1.15;

/** See `ARM_CHORD`. */
const TIP_CHORD: number = 0.45;

/** See `ARM_CHORD`. */
const LEAD_SHARE: number = 0.15;

/**
 * Degrees each shoulder travels either way: the wing from straight down to
 * straight up, the widest a drawn stroke reaches.
 */
const STROKE: number = 90;

/** Degrees a wrist sweeps its hand back: laid along the body, tucked. */
const TUCK: number = 90;

/** Colours: a feral pigeon's grey plumage, its darker hood and primaries, horn and skin. */
const PLUMAGE: string = "#8f949e";

/** See `PLUMAGE`. */
const HOOD: string = "#5f6774";

/** See `PLUMAGE`. */
const PRIMARIES: string = "#4a4f58";

/** See `PLUMAGE`. */
const HORN: string = "#3b3936";

/** See `PLUMAGE`. */
const SKIN: string = "#b5605a";
