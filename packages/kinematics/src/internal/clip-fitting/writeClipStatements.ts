import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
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
import type { checkClipClock } from "./checkClipClock";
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
  inserts?: ReturnType<typeof checkClipClock>["inserts"],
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
      const { entry, site, siteIndex }: IClipTouch = touches[contact]!;
      const before: number = counts[contact]!;
      counts[contact] = before + 1;
      const hold: IAutoMovieDirections | undefined = entry.hold && restClipHold(entry.hold, holds[index]!);
      // Fitted `rested` x/z values are absolute ground coordinates on `a`, while `meet: "surfaces"`
      // measures x/z as slip since `from`. For a point site whose x or z rested on a fitted spot,
      // emit `meet: "frames"` with the same half-turn about `+X` so the site holds that exact place.
      const restsPlace: boolean =
        entry.meet === "surfaces" &&
        (entry.hold?.x?.type === "rested" || entry.hold?.z?.type === "rested") &&
        siteIndex !== undefined && rig.rig.sites![siteIndex]!.surface.type === "point";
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

  // Both limits are firm samples. Keep a single instant, with an
  // incoming field only on channels that change value or rate.
  const outgoing = kept.filter((i) => !frames[i]!.jumps);
  const event = (i: number) => frames[i - 1]?.jumps === true;
  const point = (i: number, velocity = rates[i]!.travel) => ({
    place: vectorAt(poses[i]!.root, 0),
    velocity: AutoMovieGeometryVector3.scale(vectorAt(velocity, 0), 1 / pace),
  });
  const attitude = (i: number) => ({
    rotation: quaternionAt(poses[i]!.root, 3),
    rate: AutoMovieGeometryVector3.scale(vectorAt(rates[i]!.turning, 0), AutoMovieGeometryMath.degrees(1) / pace),
  });
  const movedAt = (i: number) => event(i) && rates[i]!.travel.some((v, axis) =>
    v !== rates[i - 1]!.travel[axis] || poses[i]!.root[axis] !== poses[i - 1]!.root[axis]);
  const turnedAt = (i: number) => event(i) && (
    rates[i]!.turning.some((v, axis) => v !== rates[i - 1]!.turning[axis]) ||
    poses[i]!.root.subarray(3).some((v, axis) => v !== poses[i - 1]!.root[axis + 3]));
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
      points: outgoing.flatMap((index) => {
        const before = inserts?.get(event(index) ? index - 1 : index);
        const arrival = rates[index]!.incomingTravel;
        const key = {
          at: instant(frames[index]!.time),
          ...point(index),
          ...(movedAt(index) && { incoming: point(index - 1) }),
          ...(arrival && { incoming: point(index, arrival) }),
        };
        return before ? [...before.map(({ offset, place, velocity }) => ({
          at: { ...from, offset }, place, velocity,
        })), key] : [key];
      }),
      attitude: {
        type: "keyed",
        keys: outgoing.map((index) => ({
          at: instant(frames[index]!.time),
          ...attitude(index),
          ...(turnedAt(index) && { incoming: attitude(index - 1) }),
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
        points: keys.flatMap(({ time, place, velocity }, i) => {
          if (keys[i + 1]?.time === time) return [];
          const prior = keys[i - 1];
          return [{
            at: instant(time), place, velocity: AutoMovieGeometryVector3.scale(velocity, 1 / pace),
            ...(prior?.time === time && (AutoMovieGeometryVector3.distance(place, prior.place) || AutoMovieGeometryVector3.distance(velocity, prior.velocity))
              ? { incoming: { place: prior.place, velocity: AutoMovieGeometryVector3.scale(prior.velocity, 1 / pace) } } : {}),
          }];
        }),
        attitude: { type: "free" },
      },
    }),
  );

  // A mapped curve can return to its initial value with nonzero tangents.
  const driven = new Set(map.channels.map(({ to }) => to));
  const live: readonly number[] = moved.filter((coordinate) => {
    const mapped = driven.size > 0 && driven.has(coordinateName(coordinate).of);
    const start = poses[0]!.values[coordinate]!;
    // Scalar units and the declared channel error are independent of
    // angular rounding. A STEP can have zero rates on both sides.
    return poses.some(({ values }, i) => mapped
      ? values[coordinate] !== start || rates[i]!.values[coordinate] !== 0
      : Math.abs(values[coordinate]! - start) > CLIP_DEGENERATE);
  });
  const active = new Set(live);
  const base: IAutoMovieStagingBase = {
    type: "base",
    location,
    id: `${clip.id}-base`,
    body,
    during,
    pace: { type: "keyed" },
    keys: outgoing.flatMap((index, order) => {
      const named: readonly number[] = order === 0 ? moved : live;
      const before = inserts?.get(event(index) ? index - 1 : index) ?? [];
      return named.length === 0
        ? []
        : [
            ...before.flatMap(({ offset, values }) => values.length === 0 ? [] : [{
              at: { ...from, offset },
              values: values.map(({ coordinate, value, rate }) => ({ ...coordinateName(coordinate), value, rate })),
            }]),
            {
              at: instant(frames[index]!.time),
              values: named.map((coordinate) => ({
                ...coordinateName(coordinate),
                ...(event(index) && (poses[index - 1]!.values[coordinate] !== poses[index]!.values[coordinate] ||
                    rates[index - 1]!.values[coordinate] !== rates[index]!.values[coordinate]) && {
                  incoming: {
                    value: poses[index - 1]!.values[coordinate]!,
                    rate: rates[index - 1]!.values[coordinate]! / pace,
                  },
                }),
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
