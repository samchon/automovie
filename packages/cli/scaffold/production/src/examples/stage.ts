import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieInstantReference,
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import type { IAutoMovieMotionStance } from "@automovie/motions";

import { moment } from "./frame";

/**
 * People and things on a level floor, and what they do.
 *
 * The floor is the body `floor`, and its site `top` lies at the origin of the
 * world with the axes of the world.
 */
export function stage(props: IStage): IStaged {
  const { id, location, people, things, end, statements } = props;
  return {
    declarations: [
      ...people.map(({ human }): IAutoMovieDeclaration => human),
      ...things.map(({ model }): IAutoMovieDeclaration => model),
    ],
    staging: {
      type: "staging",
      id,
      location,
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end,
      bodies: [
        floor(location),
        ...standing(people, location),
        ...things.map((thing): IAutoMovieStagingBody => lying(thing, location)),
      ],
      statements: [
        {
          type: "instant",
          id: START.id,
          location,
          at: { type: "second", second: 0 },
        },
        ...statements,
      ],
    },
  };
}

/** The first moment of every stage. */
export const START = moment("start");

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
  readonly location: IAutoMovieCompilerLocation;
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
  readonly model: IAutoMovieModelDeclaration;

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

/**
 * People whose soles are on the floor.
 *
 * @todo The start of a body places its hips, so the height of the hips is read
 *   from the rig. Once a start can place a sole, no rig is read here.
 */
function standing(
  people: readonly IPerson[],
  location: IAutoMovieCompilerLocation,
): readonly IAutoMovieStagingBody[] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return people.map(({ human, at }): IAutoMovieStagingBody => {
      const rig = compiler.model.product(human, { type: "rig" });
      if (!rig.success) throw new Error(JSON.stringify(rig.errors));
      const heel = rig.value.ends?.find((one) => one.id === "leftHeel");
      if (heel === undefined) throw new Error(`${human.id} has no heel.`);
      const { x, z, facing } = at;
      return {
        id: human.id,
        location,
        rig: { type: "reference", target: "human", id: human.id, location },
        start: {
          in: { type: "world" },
          place: {
            position: { x, y: -heel.rest.position.y, z },
            rotation: upright(facing),
          },
        },
      };
    });
  } finally {
    compiler.close();
  }
}

function lying(
  { model, at, fixed }: IThing,
  location: IAutoMovieCompilerLocation,
): IAutoMovieStagingBody {
  return {
    id: model.id,
    location,
    rig: { type: "reference", target: "model", id: model.id, location },
    ...(at === null
      ? {}
      : {
          start: {
            in: { type: "world" },
            place: {
              position: { x: at.x, y: at.y, z: at.z },
              rotation: upright(at.facing),
            },
          },
        }),
    ...(fixed ? { fixed } : {}),
  };
}

/** Ten metres of wood to each side. */
function floor(location: IAutoMovieCompilerLocation): IAutoMovieStagingBody {
  const [half, depth] = [10, 0.5];
  const level: IAutoMovieQuaternion = upright(0);
  return {
    id: "floor",
    location,
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: { x: 0, y: 0, z: 0 }, rotation: level },
    },
    rig: {
      type: "rig",
      id: "floor",
      location,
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
                rotation: level,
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
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: level },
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

function upright(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}
