import type {
  IAutoMovieResolvedCoordinateUse,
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
import { acceptStaged } from "./acceptStaged";

/** One base whose moments are plain seconds. */
export interface IPlainBase {
  readonly body?: number;
  readonly from: number;
  readonly to: number;
  readonly keys: readonly (readonly [second: number, values: readonly (IAutoMovieStagingValue & { readonly value: number; readonly rate?: number })[]])[];
  readonly root?: readonly (readonly [second: number, place: IAutoMovieRigidTransform])[];
  readonly pace?: IAutoMovieStagingPace;
  readonly ramp?: number;
  readonly correction?: IAutoMovieStagingBase["correction"];
}

const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const location = { file: "plain.ts", line: 1, column: 1 };

/**
 * State bodies that stand 3 metres beside each other and bases on them as they are after
 * the reading of a staging, with seconds in place of moments.
 *
 * @param starts Values that each body states at its begin.
 */
export function stageBases(
  rigs: readonly IAutoMovieRig[],
  starts: readonly (readonly (IAutoMovieStagingValue & { readonly value: number; readonly rate?: number })[])[],
  bases: readonly IPlainBase[],
  end: number,
): { readonly staging: IAutoMovieResolvedStaging; readonly schedule: IAutoMovieResolvedSchedule } {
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
  const place = (body: number): IAutoMovieRigidTransform => ({ ...still, position: { x: 3 * body, y: 0, z: 0 } });
  const statements: readonly IAutoMovieResolvedStatement[] = bases.map(({ body = 0, from, to, keys, root, pace = { type: "keyed" }, ramp, correction }, index) => {
    const at = { type: "instant" as const, id: "plain" };
    const ends: readonly [number, number] = [moment(from), moment(to)];
    return {
      address: { path: [`base-${index}`], passes: [] }, location, from: ends[0], to: ends[1], cuts: new Int32Array(0),
      frames: root === undefined ? [] : [{ type: "fixed", body: -1, link: -1, site: -1, transform: still }],
      bodies: Int32Array.of(body), sets: [], statements: new Int32Array(0), rank: null,
      moments: Int32Array.from([...ends, ...keys.map(([second]) => moment(second)), ...(root ?? []).map(([second]) => moment(second))]),
      coordinates: [
        ...keys.flatMap(([, values]) => values.map((value) => use(body, value))),
        ...(correction?.by ?? []).map((one) => use(body, one)),
        ...(correction?.costs ?? []).map((one) => use(body, one.coordinate)),
      ],
      statement: {
        type: "base", id: `base-${index}`, location, body: `body-${body}`, during: { type: "interval", from: at, to: at },
        keys: keys.map(([, values]) => ({ at, values: [...values] })), pace,
        ...(root === undefined ? {} : { root: { in: { type: "world" }, keys: root.map(([, one]) => ({ at, place: one })) } }),
        ...(ramp === undefined ? {} : { ramp }), ...(correction === undefined ? {} : { correction }),
      },
    } as IAutoMovieResolvedStatement;
  });
  const staging: IAutoMovieResolvedStaging = {
    staging: {
      type: "staging", id: "plain", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, statements: [],
      bodies: rigs.map((rig, body) => ({ id: `body-${body}`, location, rig, start: { in: { type: "world" }, place: place(body), values: [...(starts[body] ?? [])] } })),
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
  return { staging, schedule: { seconds: Float64Array.from(seconds), phases: [], missed: [] } };
}
