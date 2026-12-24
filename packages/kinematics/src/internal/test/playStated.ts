import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "./acceptStaged";
import { readStaged } from "./readStaged";

/**
 * Read a declared staging and play a motion of it that is written by hand, one cubic for
 * each number.
 *
 * Nothing is solved, so a fault that a test puts into the curves stands in the motion as it
 * was put there.
 */
export function playStated(props: playStated.IProps): playStated.IPlayed {
  const { end, bodies, happened = {}, instants = {}, loads = {}, points = {} } = props;
  const location: IAutoMovieStaging["location"] = { file: "played.ts", line: 1, column: 1 };
  const curves: IAutoMovieStagedCurve[] = [];
  const add = (kind: IAutoMovieStagedCurve["kind"], stated: playStated.ICurve): number => curves.push(curveOf(kind, stated, end)) - 1;
  const firstOf = (stated: playStated.ICurve): readonly number[] => {
    const { coefficients, width } = curveOf("place", stated, end);
    return Array.from({ length: width }, (_, axis) => coefficients[4 * axis]!);
  };
  const named = (name: string) => {
    const [of, axis] = name.split(".");
    return { of: of!, ...(axis === undefined ? {} : { axis }) };
  };

  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    type: "staging", id: props.id ?? "played", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001, ...props.tolerance },
    gravity: props.gravity ?? { x: 0, y: -9.81, z: 0 }, clearance: props.clearance ?? null, end: { type: "instant", id: "last" },
    bodies: bodies.map(({ id, rig, fixed = false, place = NOWHERE, attitude = UPRIGHT, values = {}, by }) => {
      const [[x, y, z], [qx, qy, qz, qw]] = [firstOf(place), firstOf(attitude)];
      return {
        id, location, rig, fixed,
        start: {
          in: by === undefined ? { type: "world" } : { type: "body", body: by.body, ...(by.frame === undefined ? {} : { frame: by.frame }) },
          place: { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } },
          values: Object.entries(values).map(([name, stated]) => ({ ...named(name), value: firstOf([stated])[0]! })),
        },
      };
    }),
    statements: [
      ...Object.entries({ start: 0, last: end, ...instants }).map(([id, second]): IAutoMovieStagingStatement =>
        ({ type: "instant", id, location, at: { type: "second", second } })),
      ...props.statements,
    ],
  }));
  const numberOf = (id: string): number => staging.statements.findIndex(({ address }) => address.path.at(-1) === id);
  const { missed, seconds } = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: staging.moments, durations: staging.durations, tolerance: staging.staging.tolerance.time, wanted: [], cuts: [],
    events: Object.entries(happened).map(([id, second]) => ({ moment: staging.statements[numberOf(id)]!.from, second })),
  }));
  const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed }));

  const secondOf = (moment: number): number => (seconds[moment]! <= end ? seconds[moment]! : end);
  const relations: readonly IAutoMovieStagedRelation[] = staging.statements
    .filter(({ from, statement }) => statement.type === "relation" && seconds[from]! < end)
    .map(({ address, frames, from, to }: IAutoMovieResolvedStatement) => {
      const id: string = address.path.at(-1)!;
      const load: playStated.ILoad | undefined = loads[id];
      return {
        statement: address, interval: { start: secondOf(from), end: secondOf(to) }, a: frames[0]!, b: frames[1]!, lead: -1,
        point: points[id] ? add("place", points[id]) : -1,
        force: load ? add("place", load.force) : -1, moment: load?.moment ? add("place", load.moment) : -1,
      };
    });
  const motion: IAutoMovieStagedMotion = {
    type: "staged-motion", staging: staging.staging.id, digest: "played", interval: { start: 0, end }, relations, events: [],
    orders: [{ interval: { start: 0, end }, bodies: Int32Array.from(staging.bodies.keys()) }],
    instants: staging.statements.flatMap(({ address, from, statement }) =>
      statement.type === "instant" ? [{ statement: address, second: seconds[from]! <= end ? seconds[from]! : null }] : []),
    bodies: bodies.map(({ id, place = NOWHERE, attitude = UPRIGHT, values = {}, by }, body) => {
      const { rig } = staging.bodies[body]!;
      const placed = { interval: { start: 0, end }, place: add("place", place), attitude: add("attitude", attitude) };
      const stated = new Map(Object.entries(values).map(([name, one]) => {
        const { of, axis } = named(name);
        const found: number = rig.coordinates.findIndex((two) => two.of === of && (axis === undefined || two.axis === axis));
        if (found < 0) throw new Error(`${id} has no coordinate ${name}.`);
        return [found, one] as const;
      }));
      return {
        id, rig, exists: [{ start: 0, end }], loose: [],
        placements: [
          by === undefined
            ? { type: "free", ...placed }
            : {
                type: "held", ...placed, link: by.link ?? 0, body: bodies.findIndex((one) => one.id === by.body),
                relation: relations.findIndex(({ statement }) => statement.path.at(-1) === by.relation),
              },
        ],
        coordinates: Int32Array.from(rig.coordinates, (_, index) => {
          const one = stated.get(index);
          return one === undefined || typeof one === "number" ? -1 : add("scalar", [one]);
        }),
        still: Float64Array.from(rig.coordinates, ({ rest }, index) => {
          const one = stated.get(index);
          return typeof one === "number" ? one : rest;
        }),
      };
    }),
    curves,
  };
  return { staging, schedule, motion, numberOf };
}

const NOWHERE: playStated.ICurve = [0, 0, 0];
const UPRIGHT: playStated.ICurve = [0, 0, 0, 1];

function curveOf(kind: IAutoMovieStagedCurve["kind"], stated: playStated.ICurve, end: number): IAutoMovieStagedCurve {
  if ("coefficients" in stated) return stated;
  return {
    kind, width: stated.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end),
    coefficients: Float64Array.from(stated.flatMap((one) => {
      const powers: readonly number[] = typeof one === "number" ? [one] : one;
      return [0, 1, 2, 3].map((power) => powers[power] ?? 0);
    })),
  };
}
export namespace playStated {
  /**
   * One entry for each component: a number that stays, or the factors of the powers of time
   * from the begin on, lowest first. Or a whole curve.
   */
  export type ICurve = readonly (number | readonly number[])[] | IAutoMovieStagedCurve;

  /** What is stated and what is played. */
  export interface IProps {
    /** Id of the staging. Absent, `played`. */
    readonly id?: string;

    /** The bodies. */
    readonly bodies: readonly IBody[];

    /** Everything but the plain instants. */
    readonly statements: readonly IAutoMovieStagingStatement[];

    /** Seconds of plain instants beside `start` at 0 and `last` at the end. */
    readonly instants?: Readonly<Record<string, number>>;

    /** Second at which each event happened, `null` for one that never did. */
    readonly happened?: Readonly<Record<string, number | null>>;

    /** Second at which the motion ends. */
    readonly end: number;

    /** What differs from 1 mm, 0.1 degrees and 1 ms. */
    readonly tolerance?: Partial<IAutoMovieTolerance>;

    /** What all pairs keep. Absent, nobody states it. */
    readonly clearance?: IAutoMovieStaging["clearance"];

    /** Absent, 9.81 m/s2 downward. */
    readonly gravity?: IAutoMovieVector3;

    /** What relations pass, in the axes of their first frame, by id. */
    readonly loads?: Readonly<Record<string, ILoad>>;

    /** Where surfaces touch in the world, by id of the relation. */
    readonly points?: Readonly<Record<string, ICurve>>;
  }

  /** What a relation passes from its first frame to its second one. */
  export interface ILoad {
    /** Newtons. */
    readonly force: ICurve;

    /** Newton metres. Absent, none. */
    readonly moment?: ICurve;
  }

  /** One body. */
  export interface IBody {
    /** Its id. */
    readonly id: string;

    /** Its rig. */
    readonly rig: IAutoMovieRig;

    /** Whether its root stays where it is. Absent, not. */
    readonly fixed?: boolean;

    /** Its root in the world or in the frame of its holder, metres. Absent, 0. */
    readonly place?: ICurve;

    /** Its attitude there, as a quaternion. Absent, that of the frame. */
    readonly attitude?: ICurve;

    /** Its coordinates by the name of the joint, or by `joint.axis`. Absent ones rest. */
    readonly values?: Readonly<Record<string, number | readonly number[]>>;

    /** What holds it all the time. Absent, the world carries it. */
    readonly by?: IHolder;
  }

  /** The holder of a body. */
  export interface IHolder {
    /** Id of the relation. */
    readonly relation: string;

    /** Id of the other body. */
    readonly body: string;

    /** Number of its link. Absent, its root. */
    readonly link?: number;

    /** Name of the frame of that link. Absent, that of the body. */
    readonly frame?: string;
  }

  /** The staging as it was read, with its motion. */
  export interface IPlayed {
    /** The staging. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Its seconds and phases. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The motion with exactly the curves that were stated. */
    readonly motion: IAutoMovieStagedMotion;

    /** Number of the statement with an id. */
    readonly numberOf: (id: string) => number;
  }
}
