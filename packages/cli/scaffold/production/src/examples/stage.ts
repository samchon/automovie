import type {
  AutoMovieBodySide,
  IAutoMovieDeclaration,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieInstantReference,
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import type { IAutoMovieMotionStance } from "@automovie/motions";

import { beside, facing, frame, moment } from "./frame";

/**
 * People and things on a level floor, and what they do.
 *
 * The floor is the body `floor`, and its site `top` lies at the origin of the
 * world with the axes of the world.
 */
export function stage(props: IStage): IStaged {
  const { id, people, things, end, statements } = props;
  return {
    declarations: [
      ...people.map(({ human }): IAutoMovieDeclaration => human),
      ...things.map(({ model }): IAutoMovieDeclaration => model),
    ],
    staging: {
      type: "staging",
      id,
      // Chosen: a millimetre, half a degree and a millisecond are too little to be seen in a shot of people.
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end,
      bodies: [
        floor(),
        ...people.map(standing),
        ...things.map(lying),
      ],
      statements: [
        {
          type: "instant",
          id: START.id,
          at: { type: "second", second: 0 },
        },
        ...statements,
      ],
    },
  };
}

/** The first moment of every stage. */
export const START = moment("start");

/** The top of the floor. */
export const FLOOR: IAutoMovieFrameReference = frame("floor", "top");

/** Where one foot stands when the body is at a place. Chosen: a hand's breadth aside and a little ahead, since the sole lies more before the ankle than behind it. */
function footprint(
  { x, z, facing: turned }: ISpot,
  side: AutoMovieBodySide,
): IAutoMovieFrameReference {
  return beside(beside(FLOOR, { x, z, turn: turned }), {
    x: side === "left" ? 0.1 : -0.1,
    z: 0.04,
  });
}

/** The acts of a beat say everything, and its stance adds nothing. */
export const UNSTATED: IAutoMovieMotionStance = {
  bearings: [],
  balanced: [],
  root: null,
  named: [],
  joints: [],
  free: [],
};

/** Who and what there is, and what happens. */
export interface IStage {
  readonly id: string;
  readonly people: readonly IPerson[];
  readonly things: readonly IThing[];

  /** When the last act and its echo are over. */
  readonly end: IAutoMovieInstantReference;
  readonly statements: readonly IAutoMovieStagingStatement[];
}

/** A place on the floor. */
export interface ISpot {
  /** Metres. */
  readonly x: number;
  readonly z: number;

  /** Degrees about the vertical. At 0 one faces `+Z`, at 90 `+X`. */
  readonly facing: number;
}

/** A person and where they stand at first, with hanging arms. */
export interface IPerson {
  readonly human: IAutoMovieHumanInput;
  readonly at: ISpot;
}

/** A thing and where it lies at first. */
export interface IThing {
  readonly model: IAutoMovieModelDeclaration | IAutoMoviePartModel;

  /** Its origin. `null`, an act holds it from the first moment on. */
  readonly at: (ISpot & { readonly y: number }) | null;

  /** Whether nothing moves it. */
  readonly fixed: boolean;
}

/** The declarations and the staging, as a prepared module exports them. */
export interface IStaged {
  readonly declarations: readonly IAutoMovieDeclaration[];
  readonly staging: IAutoMovieStaging;
}

/** A person whose sole is on the floor. The body follows from there. */
function standing({ human, at }: IPerson): IAutoMovieStagingBody {
  return {
    id: human.id,
    rig: { type: "reference", target: "human", id: human.id },
    start: {
      in: facing(footprint(at, "left")),
      frame: "leftSole",
      place: ORIGIN,
    },
  };
}

function lying({ model, at, fixed }: IThing): IAutoMovieStagingBody {
  return {
    id: model.id,
    rig: { type: "reference", target: model.type, id: model.id },
    ...(at === null
      ? {}
      : {
          start: {
            in: beside(
              { type: "world" },
              { x: at.x, y: at.y, z: at.z, turn: at.facing },
            ),
            place: ORIGIN,
          },
        }),
    ...(fixed ? { fixed } : {}),
  };
}

/** Ten metres of wood to each side. Its size, thickness and friction are chosen: nobody walks off it or slips on it. */
function floor(): IAutoMovieStagingBody {
  const [half, depth] = [10, 0.5];
  return {
    id: "floor",
    fixed: true,
    start: { in: { type: "world" }, place: ORIGIN },
    rig: {
      type: "rig",
      id: "floor",
      materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0 }],
      links: [
        {
          id: "slab",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "hull",
              material: "wood",
              halfExtents: { x: half, y: depth, z: half },
              transform: {
                position: { x: 0, y: -depth, z: 0 },
                rotation: ORIGIN.rotation,
              },
            },
          ],
        },
      ],
      sites: [
        {
          id: "top",
          material: "wood",
          on: {
            type: "link",
            id: "slab",
            frame: ORIGIN,
          },
          surface: {
            type: "patch",
            outline: [
              { x: -half, z: -half },
              { x: half, z: -half },
              { x: half, z: half },
              { x: -half, z: half },
            ],
          },
        },
      ],
    },
  };
}

/** Exactly on a frame, with its axes. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
