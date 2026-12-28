import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieClipFit,
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingValue,
  IAutoMovieStagingVector3,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "../acceptStaged";

/**
 * Read a fit at a second behind its first instant, by nothing but the numbers of its
 * statements, and tell the place of a link or site by its id.
 *
 * This is the base alone. No relation of the fit corrects it.
 */
export function playClipFit(fit: IAutoMovieClipFit, rig: IAutoMovieResolvedRig): (second: number) => (id: string) => IAutoMovieRigidTransform {
  const names = ({ of, axis }: IAutoMovieStagingValue, one: IAutoMovieResolvedRig["coordinates"][number]): boolean =>
    of === one.of && (axis === undefined || axis === one.axis);
  const base = fit.statements.flatMap((statement) => statement.type === "base" ? statement.keys : []);
  const coordinates = rig.coordinates.map((one) => {
    const keys: readonly IRow[] = base.flatMap(({ at, values: stated }) => {
      const value: IAutoMovieStagingValue | undefined = stated.find((key) => names(key, one));
      if (!value) return [];
      const limits = value.incoming ? [value.incoming, value] : [value];
      return limits.map((limit) => ({ time: offset(at), row: [Number(limit.value)], rate: [Number(limit.rate)] }));
    });
    return keys.length ? keys : Number(fit.start.values?.find((value) => names(value, one))?.value ?? one.rest);
  });

  const courses = fit.statements.flatMap((statement) => (statement.type === "path" && statement.course.type === "points" ? [statement.course] : []));
  const way = courses.find(({ attitude }) => attitude.type === "keyed");
  if (way?.attitude.type !== "keyed") throw new Error("The fit has no way for its root.");
  const travel = way.points.flatMap((point) => {
    const limits = point.incoming ? [point.incoming, point] : [point];
    return limits.map(({ place, velocity }) => ({
      time: offset(point.at!), row: numbers(vector(place)), rate: numbers(vector(velocity!)),
    }));
  });
  let last: IAutoMovieQuaternion = way.attitude.keys[0]!.rotation;
  const turns: IRow[] = [];
  for (const key of way.attitude.keys) {
    const limits = key.incoming ? [key.incoming, key] : [key];
    for (const { rotation, rate } of limits) {
      last = Q.dot(last, rotation) < 0 ? { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: -rotation.w } : rotation;
      const speed: IAutoMovieQuaternion = Q.multiply({ ...V.scale(vector(rate!), M.radians(0.5)), w: 0 }, last);
      turns.push({ time: offset(key.at), row: [...numbers(last), last.w], rate: [...numbers(speed), speed.w] });
    }
  }
  return (second) => {
    const values = Float64Array.from(coordinates, (keys) => typeof keys === "number" ? keys : join(keys, second)[0]!);
    const [x, y, z] = join(travel, second);
    const [qx, qy, qz, qw] = join(turns, second);

    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {},
      pose: {
        body: 0, values, velocity: null, rates: null,
        root: { position: { x: x!, y: y!, z: z! }, rotation: Q.normalize({ x: qx!, y: qy!, z: qz!, w: qw! }) },
      },
    }));
    const frame = (link: number): IAutoMovieRigidTransform => {
      const at = (index: number): number => frames[7 * link + index]!;
      return { position: { x: at(0), y: at(1), z: at(2) }, rotation: { x: at(3), y: at(4), z: at(5), w: at(6) } };
    };
    return (id) => {
      const site = rig.rig.sites?.find((one) => one.id === id);
      if (site?.on.type !== "link") return frame(rig.links.findIndex((one) => one.id === id));
      const { id: carrier, frame: inside } = site.on;
      const { position, rotation } = frame(rig.links.findIndex((one) => one.id === carrier));
      return { position: V.add(position, Q.rotateVector(rotation, inside.position)), rotation: Q.multiply(rotation, inside.rotation) };
    };
  };
}

/** The numbers of a key and their rates. */
interface IRow {
  readonly time: number;
  readonly row: readonly number[];
  readonly rate: readonly number[];
}

const numbers = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];

/** Require plain numeric components on a fitted vector. */
function vector(value: IAutoMovieStagingVector3): IAutoMovieVector3 {
  if (
    typeof value.x !== "number" ||
    typeof value.y !== "number" ||
    typeof value.z !== "number"
  )
    throw new Error("A fit gives plain vectors.");
  return { x: value.x, y: value.y, z: value.z };
}

/** Seconds behind the instant that all statements of a fit name. */
function offset(at: IAutoMovieInstantReference): number {
  if (at.type !== "instant") throw new Error("A fit names one instant alone.");
  if (typeof at.offset === "object") throw new Error("A fit gives the seconds of each key.");
  return at.offset ?? 0;
}

/** The cubics between keys at a second. Outside the keys the nearest one counts. */
function join(keys: readonly IRow[], second: number): readonly number[] {
  let after = 0;
  let high = keys.length;
  while (after < high) {
    const middle = (after + high) >>> 1;
    if (keys[middle]!.time > second) high = middle;
    else after = middle + 1;
  }
  if (after === keys.length) return keys.at(-1)!.row;
  const to: IRow = keys[after]!;
  if (after === 0) return to.row;
  const from: IRow = keys[after - 1]!;
  const piece: Float64Array = new Float64Array(4);
  return from.row.map((value, index) => {
    const span = to.time - from.time;
    Cubic.writeCubicPiece(piece, 0, 1, value, from.rate[index]! * span, to.row[index]!, to.rate[index]! * span);
    return Cubic.cubicValue(piece, 0, (second - from.time) / span);
  });
}
