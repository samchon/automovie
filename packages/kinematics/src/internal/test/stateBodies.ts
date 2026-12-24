import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { acceptStaged } from "./acceptStaged";
import { readStaged } from "./readStaged";

/**
 * Read a staging of bodies that stand where they are told, with a second for every moment, so
 * that a pose of it can be asked at once.
 */
export function stateBodies({ bodies, statements, instants = { start: 0, last: 1 }, tolerance }: stateBodies.IProps): stateBodies.IStated {
  const location = { file: "stated.ts", line: 1, column: 1 };
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    type: "staging", id: "stated", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001, ...tolerance },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "last" },
    bodies: bodies.map(({ id, rig, place = still, values = [], fixed = false }) => ({
      id: id ?? rig.id, location, rig, fixed, start: { in: { type: "world" }, place, values },
    })),
    statements: [
      ...Object.entries(instants).map(([id, second]): IAutoMovieStagingStatement => ({ type: "instant", id, location, at: { type: "second", second } })),
      ...statements,
    ],
  }));
  const [first, last]: readonly [number, number] = [Math.min(...Object.values(instants)), Math.max(...Object.values(instants))];
  return {
    staging,
    seconds: Float64Array.from(staging.moments, ({ second }, moment) => second ?? (moment === 0 ? first : last)),
    pose: { bodies: staging.bodies.map(({ start }, body) => ({ body, root: start!.place, values: start!.values, velocity: null, rates: null })) },
    unknowns: staging.bodies.flatMap(({ rig, fixed }, body) =>
      fixed && rig.coordinates.length === 0 ? [] : [{ body, root: !fixed, coordinates: Int32Array.from(rig.coordinates.keys()) }]),
    numbers: new Map(staging.statements.map(({ address }, number) => [address.path.at(-1)!, number])),
  };
}
export namespace stateBodies {
  /** What is stated. */
  export interface IProps {
    /** The bodies. */
    readonly bodies: readonly IBody[];

    /** Everything but the instants. */
    readonly statements: readonly IAutoMovieStagingStatement[];

    /** The second of each instant. Absent, `start` at 0 and `last` at 1. One is named `last`. */
    readonly instants?: Readonly<Record<string, number>>;

    /** What differs from 1 mm, 0.1 degrees and 1 ms. */
    readonly tolerance?: Partial<IAutoMovieTolerance>;
  }

  /** One body. */
  export interface IBody {
    /** Its rig. */
    readonly rig: IAutoMovieRig;

    /** Its id. Absent, that of the rig. */
    readonly id?: string;

    /** Its root in the world. Absent, the origin. */
    readonly place?: IAutoMovieRigidTransform;

    /** Coordinates that are not at rest. */
    readonly values?: readonly IAutoMovieStagingValue[];

    /** Whether its root stays where it is. Absent, not. */
    readonly fixed?: boolean;
  }

  /** The staging and its first pose. */
  export interface IStated {
    /** The staging as it was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The second of each moment. */
    readonly seconds: Float64Array;

    /** All bodies where they were stated, without rates. */
    readonly pose: IAutoMovieResolvedPose;

    /** Everything that can move: all roots that are not fixed and all coordinates. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /** Number of each statement by its id. */
    readonly numbers: ReadonlyMap<string, number>;
  }
}
