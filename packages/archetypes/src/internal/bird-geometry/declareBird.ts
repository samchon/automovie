import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelEntity,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { BIRD_BANDS } from "./BIRD_BANDS";

type Dim = AutoMovieArchetypeBird.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

/**
 * A standing pigeon with its wings spread level on four hinges. Each leg has
 * three free ball joints and a sole under the base of its toes.
 */
export function declareBird(
  draw: IAutoMovieModelDraw<Dim>,
  params: AutoMovieArchetypeBird.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBird.Affordance, Dim> {
  const length = { dimension: "length" } as const;
  const span = { dimension: "span" } as const;
  const mass = { dimension: "mass" } as const;
  const { minimum, maximum } = BIRD_BANDS.length;
  const lengthOf = (factor: number): Bind<number> => ({
    operator: "*",
    left: factor,
    right: length,
  });
  const spanOf = (factor: number): Bind<number> => ({
    operator: "*",
    left: factor,
    right: span,
  });

  // The bones are Johnston's lengths, declared as shares of a bird of the length
  // band's middle; that a longer bird keeps the shares is authored.
  const BONE: number = 2 / (minimum + maximum);
  const arm: Bind<number> = lengthOf((HUMERUS + ULNA) * BONE);

  const radius: Bind<number> = lengthOf(TRUNK_RADIUS);
  const head: Bind<number> = lengthOf(HEAD_RADIUS);
  const AHEAD: number = NECK_REACH + BILL + HEAD_RADIUS;

  const CHORD: number = 1 / ASPECT_RATIO;
  const armChord: Bind<number> = spanOf(ARM_CHORD * CHORD);
  const LEAD: number = LEAD_SHARE * ARM_CHORD * CHORD;
  const lead: Bind<number> = spanOf(LEAD);
  const thickness: Bind<number> = lengthOf(WING_THICKNESS);
  const hand = (x: number): Bind<number> => ({
    operator: "+",
    left: spanOf(0.5 * x),
    right: lengthOf(-x * (SHOULDER_INSET * TRUNK_RADIUS + (HUMERUS + ULNA) * BONE)),
  });
  const leg: Bind<number> = lengthOf(LEG_RADIUS);

  const parts: Bind<IAutoMovieModelElement>[] = [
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
  const connections: Bind<IAutoMovieModelConnection>[] = [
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
  const joints: Bind<IAutoMovieModelJoint<AutoMovieArchetypeBird.Affordance>>[] = [];
  const effectors: Bind<IAutoMovieModelEntity>["effectors"][number][] = [];

  for (const [side, x, inner, outer] of SIDES) {
    const tibia: string = `${side}-tibiotarsus`;
    const shank: string = `${side}-tarsometatarsus`;
    const toes: string = `${side}-toes`;
    const belly: Bind<IAutoMovieModelAnchor> = {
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
      axes: "model" as const,
      offset: {
        x: lengthOf(x * SHOULDER_INSET * TRUNK_RADIUS),
        y: lengthOf(0.5 * TRUNK_RADIUS),
        z: lengthOf(SHOULDER_AHEAD),
      },
    };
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
            { x: hand(x), y: spanOf(-TIP_CHORD * CHORD) },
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
        // One thickness under the arm wing, as the primaries tuck beneath the secondaries.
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
    type: "model",
    location: params.location,
    id: params.id ?? "bird",
    name: "bird",
    draw,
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
const ULNA: number = 0.0549;
const TIBIOTARSUS: number = 0.0581;
const TARSOMETATARSUS: number = 0.0317;

/**
 * Middle toe, metres. The midpoint of the two Archangel pigeons in Cole
 * and Hollander (1950), The American Naturalist 84:275-307, table IV
 * (https://www.jstor.org/stable/2458113).
 */
const MIDDLE_TOE: number = 0.029;

/** Authored slopes of the standing leg's bones off the vertical, degrees. */
const TARSUS_SLOPE: number = 22.5;
const TIBIA_SLOPE: number = 30;

/**
 * The rock pigeon's aspect ratio, span squared over wing area: 0.647 m and
 * 0.064 m^2 in Pennycuick (1990), Predicting wingbeat frequency and
 * wavelength of birds, J. Exp. Biol. 150:171-185 (DOI
 * 10.1242/jeb.150.1.171).
 */
const ASPECT_RATIO: number = (0.647 * 0.647) / 0.064;

/** The body's authored shape, each a share of the bird's length. */
const TRUNK_RADIUS: number = 0.1;
const TRUNK_REACH: number = 0.21;
const NECK_RISE: number = 0.1;
const NECK_REACH: number = 0.08;
const NECK_RADIUS: number = 0.045;
const HEAD_RADIUS: number = 0.07;
const BILL: number = 0.07;
const BILL_RADIUS: number = 0.012;
const TAIL_WIDTH: number = 0.22;
const WING_THICKNESS: number = 0.012;
const SHOULDER_AHEAD: number = 0.12;
const LEG_RADIUS: number = 0.012;

/** Authored places of the shoulder and the hip, shares of the trunk's radius. */
const SHOULDER_INSET: number = 0.7;
const LEG_INSET: number = 0.25;

/**
 * Authored taper of the wing: the chord at the wrist and at the tip over the
 * mean chord, and the arm chord's share ahead of the hinges.
 */
const ARM_CHORD: number = 1.15;
const TIP_CHORD: number = 0.45;
const LEAD_SHARE: number = 0.15;

/** Authored turns of the shoulder and the wrist, degrees. */
const STROKE: number = 90;
const TUCK: number = 90;

const PLUMAGE: string = "#8f949e";
const HOOD: string = "#5f6774";
const PRIMARIES: string = "#4a4f58";
const HORN: string = "#3b3936";
const SKIN: string = "#b5605a";
