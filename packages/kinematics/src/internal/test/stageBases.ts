import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBase,
  IAutoMovieStagingPace,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { listTies } from "../solve-order/listTies";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { acceptStaged } from "./acceptStaged";

/**
 * State bodies and bases on them as they are after the reading of a staging, with seconds
 * in place of moments. A body starts where a base states its root in the world from the
 * begin on, and otherwise 3 metres beside the one before it.
 *
 * @param starts Values that each body states at its begin.
 */
export function stageBases(
  rigs: readonly IAutoMovieRig[],
  starts: readonly (readonly (IAutoMovieStagingValue & { readonly value: number; readonly rate?: number })[])[],
  bases: readonly stageBases.IPlainBase[],
  end: number,
  wishes: readonly stageBases.IPlainWish[] = [],
): {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly reads: IAutoMovieResolvedReads;
} {
  const admitted: readonly IAutoMovieResolvedRig[] = rigs.map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));
  const seconds: number[] = [0, end];
  const moment = (second: number): number => seconds.push(second) - 1;
  const use = (body: number, { of, axis }: Pick<IAutoMovieStagingValue, "of" | "axis">): IAutoMovieResolvedCoordinateUse => {
    const rig: IAutoMovieResolvedRig = admitted[body]!;
    const share: number = rig.rig.shares?.findIndex((one) => one.id === of) ?? -1;
    if (share >= 0) return { body, ...rig.shares[share]! };
    const coordinate: number = rig.coordinates.findIndex((one) => one.of === of && (axis === undefined || one.axis === axis));
    if (coordinate < 0) throw new Error(`body-${body} has no coordinate ${of} ${axis}.`);
    return { body, shares: Float64Array.of(1), coordinates: Int32Array.of(coordinate) };
  };
  const place = (body: number): IAutoMovieRigidTransform =>
    bases.find((one) => (one.body ?? 0) === body && one.from === 0 && one.in === undefined && one.root !== undefined)?.root?.[0]?.[1]
    ?? { ...still, position: { x: 3 * body, y: 0, z: 0 } };
  const based: readonly IAutoMovieResolvedStatement[] = bases.map(({ body = 0, from, to, keys, root, in: frame = { type: "fixed", body: -1, link: -1, site: -1, transform: still }, pace = { type: "keyed" }, ramp, correction }, index) => {
    const at = { type: "instant" as const, id: "plain" };
    const ends: readonly [number, number] = [moment(from), moment(to)];
    return {
      address: { path: [`base-${index}`], passes: [] }, from: ends[0], to: ends[1], cuts: new Int32Array(0),
      frames: root === undefined || frame === null ? [] : [frame],
      bodies: Int32Array.of(body), sets: [], statements: new Int32Array(0), rank: null,
      moments: Int32Array.from([...ends, ...keys.map(([second]) => moment(second)), ...(root ?? []).map(([second]) => moment(second))]),
      coordinates: [
        ...keys.flatMap(([, values]) => values.map((value) => use(body, value))),
        ...(correction?.by ?? []).map((one) => use(body, one)),
        ...(correction?.costs ?? []).map((one) => use(body, one.coordinate)),
      ],
      statement: {
        type: "base", id: `base-${index}`, body: `body-${body}`, during: { type: "interval", from: at, to: at },
        keys: keys.map(([, values]) => ({ at, values: [...values] })), pace,
        ...(root === undefined ? {} : { root: { ...(frame === null ? {} : { in: { type: "world" } }), keys: root.map(([, one]) => ({ at, place: one })) } }),
        ...(ramp === undefined ? {} : { ramp }), ...(correction === undefined ? {} : { correction }),
      },
    } as IAutoMovieResolvedStatement;
  });
  const wished: readonly IAutoMovieResolvedStatement[] = wishes.map(({ body = 0, of, axis, from, to, least, most }, index) => {
    const at = { type: "instant" as const, id: "plain" };
    const begin: number = moment(from);
    const ends: readonly number[] = to === undefined ? [begin, begin] : [begin, moment(to)];
    return {
      address: { path: [`wish-${index}`], passes: [] }, from: ends[0], to: ends[1], cuts: new Int32Array(0), frames: [],
      bodies: new Int32Array(0), sets: [], statements: new Int32Array(0), rank: 1000 + index, moments: Int32Array.from(new Set(ends)),
      coordinates: [use(body, { of, ...(axis === undefined ? {} : { axis }) })],
      statement: {
        type: "goal", id: `wish-${index}`, when: to === undefined ? { type: "moment", at } : { type: "interval", from: at, to: at },
        aim: {
          type: "measure", measure: { type: "coordinate", coordinate: { body: `body-${body}`, of, ...(axis === undefined ? {} : { axis }) } },
          within: { ...(least === undefined ? {} : { least }), ...(most === undefined ? {} : { most }) }, tolerance: 0.1,
        },
      },
    } as unknown as IAutoMovieResolvedStatement;
  });
  const statements: readonly IAutoMovieResolvedStatement[] = [...based, ...wished];
  const staging: IAutoMovieResolvedStaging = {
    staging: {
      type: "staging", id: "plain", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, statements: [],
      bodies: rigs.map((rig, body) => ({ id: `body-${body}`, rig, start: { in: { type: "world" }, place: place(body), values: [...(starts[body] ?? [])] } })),
    },
    moments: seconds.map((second) => ({ statement: null, side: "at", second, between: null, shift: 0 })),
    bodies: admitted.map((rig, body) => {
      const stated = (name: "value" | "rate", other: (index: number) => number): Float64Array =>
        Float64Array.from(rig.coordinates, (_, index) => {
          for (const value of starts[body] ?? []) {
            const { coordinates, shares } = use(body, value);
            const part: number = coordinates.indexOf(index);
            if (part >= 0 && value[name] !== undefined) return value[name] * (shares?.[part] ?? 1);
          }
          return other(index);
        });
      return {
        id: `body-${body}`, rig, fixed: false, from: 0, to: 1,
        start: {
          in: { type: "fixed", body: -1, link: -1, site: -1, transform: still }, place: place(body), velocity: null,
          values: stated("value", (index) => rig.coordinates[index]!.rest), rates: stated("rate", () => 0),
        },
      };
    }),
    durations: [], statements, choices: [], cycles: [],
  };
  const roots = numberUnknowns(staging);
  const nothing = {
    reads: new Int32Array(0), moves: new Int32Array(0), ends: [], world: false, unknowns: [], may: [], changes: new Int32Array(0), values: [], statements: new Int32Array(0),
    loose: new Int32Array(0), masses: new Int32Array(0), carried: new Int32Array(0),
  };
  const reads: IAutoMovieResolvedReads = {
    // Nothing here asks who reads a joint, so the lists by body stay empty.
    roots, ties: listTies(staging, roots), bodies: [],
    statements: [...bases.map(() => nothing), ...wishes.map((one) => {
      const { body = 0, may = [], root = false } = one;
      const own: readonly number[] = [one, ...may].flatMap((name) => Array.from(use(body, name).coordinates));
      const unknowns = [{ body, root, coordinates: Int32Array.from(new Set(own)).sort((a, b) => a - b) }];
      const numbers = Int32Array.from(unknownNumbers(roots, unknowns[0]!));
      return { ...nothing, reads: numbers, moves: numbers, unknowns, may: unknowns, changes: Int32Array.of(body) };
    })],
  };
  return { staging, schedule: { seconds: Float64Array.from(seconds), phases: [], missed: [] }, reads };
}

export namespace stageBases {
  /** One base whose moments are plain seconds. */
  export interface IPlainBase {
    readonly body?: number;
    readonly from: number;
    readonly to: number;
    readonly keys: readonly (readonly [second: number, values: readonly (IAutoMovieStagingValue & { readonly value: number; readonly rate?: number })[]])[];
    readonly root?: readonly (readonly [second: number, place: IAutoMovieRigidTransform])[];

    /** Frame of the places of the root, the world when absent. `null` states none, so the way of the body counts. */
    readonly in?: IAutoMovieResolvedFrame | null;
    readonly pace?: IAutoMovieStagingPace;
    readonly ramp?: number;
    readonly correction?: IAutoMovieStagingBase["correction"];
  }

  /** One wish on the value of a coordinate, for one second or from one to another. */
  export interface IPlainWish extends Pick<IAutoMovieStagingValue, "of" | "axis"> {
    readonly body?: number;
    readonly from: number;
    readonly to?: number;
    readonly least?: number;
    readonly most?: number;

    /** Other coordinates of the body that may move for it, as those above a frame do. */
    readonly may?: readonly Pick<IAutoMovieStagingValue, "of" | "axis">[];

    /** Whether the root of the body may move for it. */
    readonly root?: boolean;
  }
}

const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
