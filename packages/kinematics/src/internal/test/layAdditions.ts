import type {
  IAutoMovieCoordinateReference,
  IAutoMovieInstantReference,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAddition,
  IAutoMovieStagingManner,
  IAutoMovieStagingResult,
  IAutoMovieStagingScalar,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { addLaws } from "../motion-addition/addLaws";
import { relateBodies } from "./relateBodies";

const WORLD: IAutoMovieResolvedFrameFixed = {
  type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

/**
 * Lay additions and manners over the movement of one body, with everything that they name
 * found by hand, so that a test of the laws needs no reading of a staging.
 *
 * The instant `start` is at second 0. A coordinate without a curve below rests.
 */
export function layAdditions(props: layAdditions.IProps): layAdditions.ILaid {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: props.rig }], relations: props.relations ?? [], instants: { start: 0, ...props.instants }, end: props.end,
  });
  const { rig } = staging.bodies[0]!;
  const count: number = staging.statements.length;
  const asked: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows"> = {
    schedule,
    staging: { ...staging, statements: [...staging.statements, ...props.additions.map(resolve)] },
    pieces: [{
      body: 0, interval: { start: 0, end: props.end }, holder: -1, place: null, attitude: null,
      coordinates: rig.coordinates.map((_, coordinate) => props.below?.[coordinate] ?? null),
      still: Float64Array.from(rig.coordinates, ({ rest }) => rest),
    }],
    additions: Int32Array.from(props.additions, (_, index) => count + index),
    tolerance: props.tolerance ?? { distance: 1e-4, angle: 1e-3, time: 1e-3 },
  };
  const added = addLaws({
    ...asked, follows: (props.follows ?? []).map(({ addition, values }) => ({ addition: count + addition, values })),
  });
  const answer: layAdditions.ILaid["answer"] = {
    ...added,
    value: {
      pieces: added.value.pieces,
      frames: added.value.frames,
      parts: added.value.parts,
    },
  };
  return {
    answer,
    tolerate: () => AutoMovieKinematicsMotionAddition.tolerate(asked).map(({ addition, factor }) => ({ addition: addition - count, factor })),
    curveOf: (coordinate) => {
      const curve: IAutoMovieStagedCurve | null | undefined = answer.value.pieces[0]?.coordinates[coordinate];
      if (!curve) throw new Error(`Coordinate ${coordinate} has no curve.`);
      return curve;
    },
  };

  function resolve(statement: IAutoMovieStagingAddition | IAutoMovieStagingManner): IAutoMovieResolvedStatement {
    const [from, to]: readonly [number, number] = [momentOf(statement.during.from), momentOf(statement.during.to)];
    const common = {
      address: { path: [statement.id], passes: [] }, location: statement.location, from, to, cuts: new Int32Array(0), sets: [],
      statements: new Int32Array(0), rank: null, statement: statement as IAutoMovieResolvedStatement["statement"],
    };
    if (statement.type === "manner") return { ...common, frames: [], bodies: Int32Array.of(0), moments: Int32Array.of(from, to), coordinates: [] };
    const { law, on, size } = statement;
    const named: readonly IAutoMovieInstantReference[] = [
      ...(law.type === "wave" ? keysOf(law.period) : law.type === "keys" ? keysOf(law.curve) : law.type === "decay" ? [law.from] : []),
      ...(size === undefined ? [] : keysOf(size)),
    ];
    return {
      ...common, bodies: new Int32Array(0), moments: Int32Array.of(from, to, ...named.map(momentOf)),
      frames: on.flatMap((target) => (target.type === "frame" ? [WORLD, WORLD] : [])),
      coordinates: [...on.flatMap((target) => (target.type === "coordinate" ? [target.coordinate] : [])), ...(law.type === "lag" ? [law.of] : [])].map(useOf),
    };
  }

  function keysOf(scalar: IAutoMovieStagingScalar): readonly IAutoMovieInstantReference[] {
    return typeof scalar === "object" && "keys" in scalar ? scalar.keys.map(({ at }) => at) : [];
  }

  /** An interval that names no end lasts to the end of the staging. */
  function momentOf(at: IAutoMovieInstantReference | null): number {
    if (at === null) return 1;
    const found: IAutoMovieResolvedStatement | undefined = at.type === "instant" ? staging.statements.find(({ address }) => address.path[0] === at.id) : undefined;
    if (!found) throw new Error("An addition names an instant that the test does not state.");
    return found.from;
  }

  function useOf({ of, axis }: IAutoMovieCoordinateReference): IAutoMovieResolvedCoordinateUse {
    const found: number = rig.coordinates.findIndex((one) => one.of === of && (axis === undefined || one.axis === axis));
    if (found < 0) throw new Error(`The rig has no coordinate ${of} ${axis}.`);
    return { body: 0, coordinates: Int32Array.of(found), shares: null };
  }
}
export namespace layAdditions {
  /** What is asked. */
  export interface IProps {
    /** The rig of the body. */
    readonly rig: IAutoMovieRig;

    /** Second at which the staging ends. */
    readonly end: number;

    /** What lies over the movement. */
    readonly additions: readonly (IAutoMovieStagingAddition | IAutoMovieStagingManner)[];

    /** Seconds of the instants that they name beside `start`. */
    readonly instants?: Readonly<Record<string, number>>;

    /** The movement below, by coordinate. */
    readonly below?: Readonly<Record<number, IAutoMovieStagedCurve>>;

    /** What the body is held by. */
    readonly relations?: relateBodies.IProps["relations"];

    /** The measured values, by number of the addition in the list. */
    readonly follows?: readonly AutoMovieKinematicsMotionAddition.IFollowed[];

    /** Greatest error. Absent, 0.1 mm, 0.001 degrees and 1 ms. */
    readonly tolerance?: IAutoMovieTolerance;
  }

  /** The answer, and its curves by coordinate. */
  export interface ILaid {
    readonly answer: IAutoMovieStagingResult<AutoMovieKinematicsMotionAddition.IAdded, AutoMovieKinematicsMotionAddition.IAdded>;
    readonly curveOf: (coordinate: number) => IAutoMovieStagedCurve;

    /** How far the factor of each addition that follows a measure may be wrong, by its number in the list. */
    readonly tolerate: () => readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[];
  }
}
