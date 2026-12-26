import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlaceState } from "./IPlaceState";
import { carryingFrame } from "./carryingFrame";
import { partedAt } from "./partedAt";
import { readPlace } from "./readPlace";
import { standingFrame } from "./standingFrame";

/**
 * Read one body from its curves with its velocities, or say what is missing.
 *
 * The root of a body that another one holds is stated in the axes of a link of it, so that
 * link is placed first.
 *
 * @param seen Bodies that were read at this second already, by number. New ones are added.
 * @param asked The coordinates that are read of each body, from {@link coordinatesOnWay}. Another coordinate has no
 * value that counts. Absent, or for a body that it does not name, all of them are read. One `seen` belongs to one `asked`.
 */
export function poseBody(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
  seen: Map<number, IBody>,
  asked?: ReadonlyMap<number, ReadonlySet<number>>,
): IBody | string {
  const known: IBody | undefined = seen.get(body);
  if (known !== undefined) return known;
  const { id, rig, start } = staging.bodies[body]!;
  const covering: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one: IAutoMovieResolvedPieces): boolean => one.body === body && one.interval.start <= second && second <= one.interval.end,
  );
  const own: IAutoMovieResolvedPieces | undefined = side === "left"
    ? covering[0]
    : covering.at(-1);
  const values: Float64Array = Float64Array.from(
    own?.still ?? start?.values ?? rig.coordinates.map(({ rest }): number => rest),
  );
  const rates: Float64Array = new Float64Array(values.length);
  for (const number of asked?.get(body) ?? values.keys()) {
    const curve: IAutoMovieStagedCurve | null | undefined = own?.coordinates[number];
    if (curve)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        side,
        values,
        rates,
        number,
      );
  }

  const root: Pick<IBody, "root" | "velocity"> | string = placeRoot(
    staging,
    pieces,
    own,
    body,
    second,
    side,
    seen,
    asked,
  );
  if (typeof root === "string")
    return `${root} ${id} has no place at ${second} s.`;
  const parted: IBody["parted"] | string = partedAt(own, second, side);
  if (typeof parted === "string")
    return `${parted} A link of ${id} that came off has no place at ${second} s.`;
  const read: IBody = {
    body,
    values,
    rates,
    ...root,
    ...(parted?.length && { parted }),
  };
  seen.set(body, read);
  return read;
}

type IBody = IAutoMovieResolvedPose.IBody;

function placeRoot(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  own: IAutoMovieResolvedPieces | undefined,
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
  seen: Map<number, IBody>,
  asked: ReadonlyMap<number, ReadonlySet<number>> | undefined,
): Pick<IBody, "root" | "velocity"> | string {
  const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (own === undefined || own.place === null || own.attitude === null) {
    const stands: IAutoMovieRigidTransform | null = standingFrame(staging, {
      type: "fixed",
      body,
      link: 0,
      site: -1,
      transform: {
        position: nothing,
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
    });
    return stands === null
      ? "No curve states its root."
      : { root: stands, velocity: { linear: nothing, angular: nothing } };
  }
  const read: IPlaceState | string = readPlace(
    own.place,
    own.attitude,
    second,
    side,
  );
  if (typeof read === "string") return read;
  const { at: root, velocity: local }: IPlaceState = read;
  if (own.holder < 0) return { root, velocity: local };

  const frame: IAutoMovieResolvedFrameFixed | null = carryingFrame(
    staging,
    own.holder,
    body,
  );
  if (frame === null)
    return `Relation ${own.holder} names no link that carries it.`;
  const holder: IBody | string = poseBody(
    staging,
    pieces,
    frame.body,
    second,
    side,
    seen,
    asked,
  );
  if (typeof holder === "string") return holder;
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig: staging.bodies[frame.body]!.rig,
    pose: holder,
    want: { links: Int32Array.of(frame.link), velocities: true },
  });
  if (!swept.success) return swept.errors[0]!.reason;
  const at: readonly number[] = Array.from(
    swept.value.frames.subarray(7 * frame.link, 7 * frame.link + 7),
  );
  const moves: readonly number[] = Array.from(
    swept.value.velocities!.subarray(6 * frame.link, 6 * frame.link + 6),
  );
  const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({
    x: x!,
    y: y!,
    z: z!,
  });
  const turn: IAutoMovieQuaternion = { ...vector(at.slice(3)), w: at[6]! };
  const spin: IAutoMovieVector3 = vector(moves.slice(3));
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const away: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    root.position,
  );
  return {
    root: {
      position: add(vector(at), away),
      rotation: AutoMovieGeometryQuaternion.multiply(turn, root.rotation),
    },
    velocity: {
      linear: add(
        add(
          vector(moves),
          scale(cross(spin, away), AutoMovieGeometryMath.radians(1)),
        ),
        AutoMovieGeometryQuaternion.rotateVector(turn, local.linear),
      ),
      angular: add(
        spin,
        AutoMovieGeometryQuaternion.rotateVector(turn, local.angular),
      ),
    },
  };
}
