import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
  const indices = new Map<string, number[]>();
  for (const [i, { of }] of rig.coordinates.entries()) {
    const group = indices.get(of) ?? [];
    group.push(i);
    indices.set(of, group);
  }
  const rows: IRow[][] = rig.coordinates.map(() => []);
  // A key can contain a whole joint and one of its axes. As in the
  // statement reader the first matching value wins for that axis.
  const seen = new Uint32Array(rows.length);
  let key = 0;
  const each = (values: readonly IAutoMovieStagingValue[], add: (i: number, value: IAutoMovieStagingValue) => void) => {
    ++key;
    for (const value of values) {
      const group = indices.get(value.of);
      if (!group) continue;
      for (const i of group) {
        if (seen[i] === key || (value.axis !== undefined && value.axis !== rig.coordinates[i]!.axis)) continue;
        seen[i] = key;
        add(i, value);
      }
    }
  };
  for (const statement of fit.statements) {
    if (statement.type !== "base") continue;
    for (const { at, values } of statement.keys) {
      const time = offset(at);
      each(values, (i, value) => {
        const append = (limit: Pick<IAutoMovieStagingValue, "value" | "rate">) =>
          rows[i]!.push({ time, row: [Number(limit.value)], rate: [Number(limit.rate)] });
        if (value.incoming) append(value.incoming);
        append(value);
      });
    }
  }
  const coordinates: (IRow[] | number)[] = rows.map((list, i) => list.length ? list : rig.coordinates[i]!.rest);
  if (fit.start.values) each(fit.start.values, (i, value) => {
    if (!rows[i]!.length) coordinates[i] = Number(value.value);
  });
  const links = new Map(rig.links.map(({ id }, i) => [id, i]));
  const sites = new Map(rig.rig.sites?.map((site) => [site.id, site]));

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
      last = AutoMovieGeometryQuaternion.dot(last, rotation) < 0 ? { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: -rotation.w } : rotation;
      const speed: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply({ ...AutoMovieGeometryVector3.scale(vector(rate!), AutoMovieGeometryMath.radians(0.5)), w: 0 }, last);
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
        root: { position: { x: x!, y: y!, z: z! }, rotation: AutoMovieGeometryQuaternion.normalize({ x: qx!, y: qy!, z: qz!, w: qw! }) },
      },
    }));
    const frame = (link: number): IAutoMovieRigidTransform => {
      const at = (index: number): number => frames[7 * link + index]!;
      return { position: { x: at(0), y: at(1), z: at(2) }, rotation: { x: at(3), y: at(4), z: at(5), w: at(6) } };
    };
    return (id) => {
      const site = sites.get(id);
      if (site?.on.type !== "link") return frame(links.get(id) ?? -1);
      const { id: carrier, frame: inside } = site.on;
      const { position, rotation } = frame(links.get(carrier) ?? -1);
      return { position: AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, inside.position)), rotation: AutoMovieGeometryQuaternion.multiply(rotation, inside.rotation) };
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
  const span = to.time - from.time;
  return from.row.map((value, index) => {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(piece, 0, 1, value, from.rate[index]! * span, to.row[index]!, to.rate[index]! * span);
    return AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, (second - from.time) / span);
  });
}
