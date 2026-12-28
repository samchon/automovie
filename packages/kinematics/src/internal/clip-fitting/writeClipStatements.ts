import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieInstantNamed,
  IAutoMovieStagingBase,
  IAutoMovieStagingInterval,
  IAutoMovieStagingPath,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import { readWritten } from "../staging-reading/readWritten";
import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipFrame } from "./IClipFrame";
import type { IClipHold } from "./IClipHold";
import type { IClipKeys } from "./IClipKeys";
import type { IClipSpan } from "./IClipSpan";
import type { IClipTouch } from "./IClipTouch";
import type { IClipWay } from "./IClipWay";
import { nameRigCoordinate } from "./nameRigCoordinate";
import { restClipHold } from "./restClipHold";

/**
 * Write a fit as ordinary statements: a relation for each span, a way for the root and
 * for each end that keeps its place, and a base for the joints.
 *
 * Every instant is the given one with an offset, so the statements stand in a cycle as
 * they are. Their source position is that of the rig, the one declaration in the request.
 *
 * @param pace Seconds of the staging for one second of the recording.
 * @param moved Coordinates that follow the recording.
 */
export function writeClipStatements(
  { rig, body, clip, map, from, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  frames: readonly IClipFrame[],
  touches: readonly IClipTouch[],
  spans: readonly IClipSpan[],
  holds: readonly IClipHold[],
  ways: readonly IClipWay[],
  { kept, poses, rates }: IClipKeys,
  moved: readonly number[],
  pace: number,
  coordinateName = nameRigCoordinate(rig),
): readonly IAutoMovieStagingStatement[] {
  const { location } = rig.rig;
  const baseOffset: number | null = from.offset === undefined
    ? 0
    : readWritten(from.offset);
  const instant = (second: number): IAutoMovieInstantNamed => {
    const delta: number = second * pace;
    if (baseOffset !== null)
      return { ...from, offset: baseOffset + delta };
    return {
      ...from,
      offset: delta === 0
        ? from.offset!
        : { type: "sum", terms: [{ value: from.offset! }, { value: delta }] },
    };
  };
  const during: IAutoMovieStagingInterval = {
    type: "interval",
    from: instant(0),
    to: clip.duration > 0 ? instant(clip.duration) : null,
  };

  const counts = new Uint32Array(touches.length);
  const relations: readonly IAutoMovieStagingRelation[] = spans.map(
    ({ contact, during: { start, end } }, index) => {
      const { entry, site }: IClipTouch = touches[contact]!;
      const before: number = counts[contact]!;
      counts[contact] = before + 1;
      const hold: IAutoMovieDirections | undefined = entry.hold && restClipHold(entry.hold, holds[index]!);
      // Fitted `rested` x/z values are absolute ground coordinates on `a`, while `meet: "surfaces"`
      // measures x/z as slip since `from`. For a point site whose x or z rested on a fitted spot,
      // emit `meet: "frames"` with the same half-turn about `+X` so the site holds that exact place.
      const restsPlace: boolean =
        entry.meet === "surfaces" &&
        (entry.hold?.x?.type === "rested" || entry.hold?.z?.type === "rested") &&
        rig.rig.sites?.find(({ id }) => id === site)?.surface.type === "point";
      return {
        type: "relation",
        location,
        id: before ? `${entry.id}-${before + 1}` : entry.id,
        during: { type: "interval", from: instant(start), to: instant(end) },
        a: entry.a,
        b: restsPlace
          ? {
              type: "offset",
              from: { type: "body", body, frame: site },
              by: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 1, y: 0, z: 0, w: 0 },
              },
            }
          : { type: "body", body, frame: site },
        meet: restsPlace ? "frames" : entry.meet,
        ...(hold && { hold }),
        ...(entry.begin && { begin: entry.begin }),
        ...(entry.end && { end: entry.end }),
      };
    },
  );

  const root: IAutoMovieStagingPath = {
    type: "path",
    location,
    id: `${clip.id}-root`,
    during,
    tolerance,
    pace: { type: "keyed" },
    course: {
      type: "points",
      frame: { type: "body", body },
      in: map.place.in,
      points: kept.map((index) => ({
        at: instant(frames[index]!.time),
        place: vectorAt(poses[index]!.root, 0),
        velocity: V.scale(vectorAt(rates[index]!.travel, 0), 1 / pace),
      })),
      attitude: {
        type: "keyed",
        keys: kept.map((index) => ({
          at: instant(frames[index]!.time),
          rotation: quaternionAt(poses[index]!.root, 3),
          rate: V.scale(
            vectorAt(rates[index]!.turning, 0),
            M.degrees(1) / pace,
          ),
        })),
      },
    },
  };

  const ends: readonly IAutoMovieStagingPath[] = ways.map(
    ({ end, frame, from: link, keys }) => ({
      type: "path",
      location,
      id: `${clip.id}-${end}`,
      during,
      tolerance,
      pace: { type: "keyed" },
      course: {
        type: "points",
        frame,
        in: { type: "body", body, frame: link },
        points: keys.map(({ time, place, velocity }) => ({
          at: instant(time),
          place,
          velocity: V.scale(velocity, 1 / pace),
        })),
        attitude: { type: "free" },
      },
    }),
  );

  // One key is enough for a coordinate that only rounding moves.
  const live: readonly number[] = moved.filter((coordinate) =>
    poses.some(
      ({ values }) => Math.abs(values[coordinate]! - poses[0]!.values[coordinate]!) > CLIP_DEGENERATE,
    ),
  );
  const active = new Set(live);
  const base: IAutoMovieStagingBase = {
    type: "base",
    location,
    id: `${clip.id}-base`,
    body,
    during,
    pace: { type: "keyed" },
    keys: kept.flatMap((index, order) => {
      const named: readonly number[] = order === 0 ? moved : live;
      return named.length === 0
        ? []
        : [
            {
              at: instant(frames[index]!.time),
              values: named.map((coordinate) => ({
                ...coordinateName(coordinate),
                value: poses[index]!.values[coordinate]!,
                rate: active.has(coordinate)
                  ? rates[index]!.values[coordinate]! / pace
                  : 0,
              })),
            },
          ];
    }),
  };
  return [...relations, root, ...ends, ...(base.keys.length ? [base] : [])];
}
