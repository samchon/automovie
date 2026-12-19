import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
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
  /** A share of the drawn length. */
  const lengthOf = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { length: 1 } }] },
      { length },
    );
  /** A share of the drawn span. */
  const spanOf = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { span: 1 } }] },
      { span },
    );

  // The bones are Johnston's at the middle of the length band.
  const BONE: number = 2 / (minimum + maximum);
  const arm: number = lengthOf((HUMERUS + ULNA) * BONE);

  const radius: number = lengthOf(TRUNK_RADIUS);
  const head: number = lengthOf(HEAD_RADIUS);
  /** The bill's tip ahead of the breast, as a share of the length. */
  const AHEAD: number = NECK_REACH + BILL + HEAD_RADIUS;

  const CHORD: number = 1 / ASPECT_RATIO;
  const armChord: number = spanOf(ARM_CHORD * CHORD);
  const LEAD: number = LEAD_SHARE * ARM_CHORD * CHORD;
  const lead: number = spanOf(LEAD);
  const thickness: number = lengthOf(WING_THICKNESS);
  /** What half the span leaves beyond the shoulder and the arm, on a side. */
  const hand = (x: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 0.5 * x, powers: { span: 1 } },
          {
            factor: -x * (SHOULDER_INSET * TRUNK_RADIUS + (HUMERUS + ULNA) * BONE),
            powers: { length: 1 },
          },
        ],
      },
      { span, length },
    );
  const leg: number = lengthOf(LEG_RADIUS);

  const parts: IAutoMovieModelElement[] = [
    {
      id: "trunk",
      color: PLUMAGE,
      shape: {
        type: "cylinder",
        radius,
        height: lengthOf(2 * TRUNK_REACH),
      },
    },
    { id: "breast", color: PLUMAGE, shape: { type: "sphere", radius } },
    { id: "rump", color: PLUMAGE, shape: { type: "sphere", radius } },
    {
      id: "neck",
      color: HOOD,
      shape: {
        type: "strut",
        radius: lengthOf(NECK_RADIUS),
        from: {
          part: "breast",
          axes: "model",
          offset: { y: lengthOf(0.5 * TRUNK_RADIUS) },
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
        radius: lengthOf(BILL_RADIUS),
        from: {
          part: "head",
          axes: "model",
          offset: { z: lengthOf(0.8 * HEAD_RADIUS) },
        },
        to: {
          part: "head",
          align: { z: "max" },
          axes: "model",
          offset: { z: lengthOf(BILL) },
        },
      },
    },
    {
      id: "tail",
      color: PLUMAGE,
      shape: {
        type: "box",
        width: lengthOf(TAIL_WIDTH),
        height: thickness,
        // The tail ends where the bill's tip lies one length ahead.
        depth: lengthOf(1 - AHEAD - 2 * TRUNK_REACH - 0.5 * TRUNK_RADIUS),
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
        part: "breast",
        align: { y: "max" },
        axes: "model",
        offset: {
          y: lengthOf(NECK_RISE),
          z: lengthOf(NECK_REACH),
        },
      },
      child: { part: "head" },
    },
    {
      parent: {
        ...rump,
        axes: "model",
        offset: { z: lengthOf(-0.5 * TRUNK_RADIUS) },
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
    const belly: IAutoMovieModelAnchor = {
      part: "trunk",
      axes: "model",
      offset: {
        x: lengthOf(x * LEG_INSET * TRUNK_RADIUS),
        y: lengthOf(-TRUNK_RADIUS),
      },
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
            reach: { y: lengthOf(0.5 * TIBIOTARSUS * BONE) },
          },
          to: {
            ...belly,
            turn: { x: TIBIA_SLOPE },
            reach: { y: lengthOf(-0.5 * TIBIOTARSUS * BONE) },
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
            reach: { y: lengthOf(-TARSOMETATARSUS * BONE) },
          },
          to: { part: tibia, align: { y: "max" } },
        },
      },
      {
        id: toes,
        color: SKIN,
        shape: {
          type: "box",
          width: lengthOf(2 * LEG_RADIUS),
          height: leg,
          depth: lengthOf(MIDDLE_TOE * BONE),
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
        x: lengthOf(x * SHOULDER_INSET * TRUNK_RADIUS),
        y: lengthOf(0.5 * TRUNK_RADIUS),
        z: lengthOf(SHOULDER_AHEAD),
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
            { x: hand(x), y: 0 },
            {
              x: hand(x),
              y: spanOf(-TIP_CHORD * CHORD),
            },
            { x: 0, y: spanOf(LEAD - ARM_CHORD * CHORD) },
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
            y: lengthOf(-WING_THICKNESS),
            z: spanOf(-LEAD),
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
          offset: { z: spanOf(-LEAD) },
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
