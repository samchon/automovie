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
import type { movementIndex } from "./movementIndex";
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
  byBody?: PieceIndex,
  sweeps?: Map<number, Map<number, ISweptLink>>,
): IBody | string {
  const known: IBody | undefined = seen.get(body);
  if (known !== undefined) return known;
  const { id, rig, start } = staging.bodies[body]!;
  const own: IAutoMovieResolvedPieces | undefined = findCoveringPiece(
    pieces,
    body,
    second,
    side,
    byBody,
  );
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
    byBody,
    sweeps,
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
type PieceIndex = ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> | ReturnType<typeof movementIndex>;

interface ISweptLink {
  readonly position: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
  readonly linear: IAutoMovieVector3;
  readonly spin: IAutoMovieVector3;
}

function findCoveringPiece(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
  byBody?: PieceIndex,
): IAutoMovieResolvedPieces | undefined {
  const index = byBody && "ordered" in byBody ? byBody : undefined;
  const map = byBody && "byBody" in byBody ? byBody.byBody : byBody;
  const list = map === undefined ? pieces : map.get(body) ?? [];
  // A laid base has just one piece per body. Both sides see the same
  // closed interval, so repeated frame samples need no ordering lookup.
  if (map && list.length === 1) {
    const only = list[0]!;
    return only.interval.start <= second && second <= only.interval.end ? only : undefined;
  }
  // With both borders rising, the first ending or last beginning decides the side,
  // even where several pieces cover the same second. Check the other border for gaps.
  if (index?.ordered.has(body)) {
    let low = 0;
    let high = list.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const { start, end } = list[mid]!.interval;
      if (side === "left" ? end < second : start <= second) low = mid + 1;
      else high = mid;
    }
    const one = list[side === "left" ? low : low - 1];
    return one && one.interval.start <= second && second <= one.interval.end ? one : undefined;
  }
  if (side === "left") {
    for (let i: number = 0; i < list.length; ++i) {
      const one: IAutoMovieResolvedPieces = list[i]!;
      if (
        (byBody !== undefined || one.body === body) &&
        one.interval.start <= second &&
        second <= one.interval.end
      )
        return one;
    }
    return undefined;
  }
  for (let i: number = list.length - 1; i >= 0; --i) {
    const one: IAutoMovieResolvedPieces = list[i]!;
    if (
      (byBody !== undefined || one.body === body) &&
      one.interval.start <= second &&
      second <= one.interval.end
    )
      return one;
  }
  return undefined;
}

function placeRoot(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  own: IAutoMovieResolvedPieces | undefined,
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
  seen: Map<number, IBody>,
  asked: ReadonlyMap<number, ReadonlySet<number>> | undefined,
  byBody: PieceIndex | undefined,
  sweeps: Map<number, Map<number, ISweptLink>> | undefined,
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
    byBody,
    sweeps,
  );
  if (typeof holder === "string") return holder;
  let linkState: ISweptLink | undefined = sweeps?.get(frame.body)?.get(frame.link);
  if (linkState === undefined) {
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[frame.body]!.rig,
      pose: holder,
      want: { links: Int32Array.of(frame.link), velocities: true },
    });
    if (!swept.success) return swept.errors[0]!.reason;
    const fBase: number = 7 * frame.link;
    const vBase: number = 6 * frame.link;
    const frames: Float64Array = swept.value.frames;
    const vels: Float64Array = swept.value.velocities!;
    linkState = {
      position: { x: frames[fBase]!, y: frames[fBase + 1]!, z: frames[fBase + 2]! },
      turn: { x: frames[fBase + 3]!, y: frames[fBase + 4]!, z: frames[fBase + 5]!, w: frames[fBase + 6]! },
      linear: { x: vels[vBase]!, y: vels[vBase + 1]!, z: vels[vBase + 2]! },
      spin: { x: vels[vBase + 3]!, y: vels[vBase + 4]!, z: vels[vBase + 5]! },
    };
    if (sweeps !== undefined) {
      let byLink: Map<number, ISweptLink> | undefined = sweeps.get(frame.body);
      if (byLink === undefined) {
        byLink = new Map();
        sweeps.set(frame.body, byLink);
      }
      byLink.set(frame.link, linkState);
    }
  }
  const { position, turn, linear, spin }: ISweptLink = linkState;
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const away: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    root.position,
  );
  return {
    root: {
      position: add(position, away),
      rotation: AutoMovieGeometryQuaternion.multiply(turn, root.rotation),
    },
    velocity: {
      linear: add(
        add(
          linear,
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
