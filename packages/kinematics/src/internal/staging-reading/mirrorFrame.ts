import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { IMirror } from "./IMirror";
import type { IMirroredFrame } from "./IMirroredFrame";
import type { IReading } from "./IReading";
import type { PlainFrame } from "./PlainFrame";
import { mirrorBodyFrame } from "./mirrorBodyFrame";
import { mirrorTransform } from "./mirrorTransform";
import { mirrorVector } from "./mirrorVector";

/** Mirror a frame. Frames of the world, of other bodies and of a centre of mass stay. */
export function mirrorFrame(
  reading: IReading,
  mirror: IMirror,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: PlainFrame,
): IMirroredFrame {
  switch (frame.type) {
    case "world":
    case "mass":
      return { frame, turned: false };
    case "body": {
      if (frame.body !== mirror.id) return { frame, turned: false };
      const { image, by } = mirrorBodyFrame(reading, mirror, segments, frame);
      // An exact image needs no new frame around it on each pass of a symmetry.
      const { position, rotation } = by;
      if (
        position.x === 0 && position.y === 0 && position.z === 0 &&
        rotation.x === 0 && rotation.y === 0 && rotation.z === 0 && Math.abs(rotation.w) === 1
      )
        return { frame: image, turned: true };
      return { frame: { type: "offset", from: image, by }, turned: true };
    }
    case "base": {
      if (frame.frame.body !== mirror.id) return { frame, turned: false };
      const { image, by } = mirrorBodyFrame(
        reading,
        mirror,
        [...segments, "frame"],
        frame.frame,
      );
      return {
        frame: { type: "offset", from: { ...frame, frame: image }, by },
        turned: true,
      };
    }
    case "offset": {
      const from: IMirroredFrame = inner("from", frame.from);
      if (from.turned === false)
        return { frame: { ...frame, from: from.frame }, turned: false };
      const { x = 0, y = 0, z = 0 } = frame.shift ?? {};
      return {
        frame: {
          ...frame,
          from: from.frame,
          by: mirrorTransform(mirror, frame.by),
          shift: mirrorVector(mirror, { x, y, z }, false),
        },
        turned: true,
      };
    }
    case "carried": {
      const carried: IMirroredFrame = inner("frame", frame.frame);
      const from: IMirroredFrame = inner("from", frame.from);
      const to: IMirroredFrame = inner("to", frame.to);
      // The carrier delta acts on the left of `frame`, so the output's local
      // axes keep `frame`'s reflection state and commute with `offset`.
      return {
        turned: carried.turned,
        frame: {
          ...frame,
          frame: carried.frame,
          from: from.frame,
          to: to.frame,
        },
      };
    }
    case "aligned": {
      const place: IMirroredFrame = inner("place", frame.place);
      const attitude: IMirroredFrame = inner("attitude", frame.attitude);
      return {
        turned: attitude.turned,
        frame: {
          ...frame,
          place: place.frame,
          attitude: attitude.frame,
        },
      };
    }
    case "between": {
      const members: readonly IMirroredFrame[] = frame.members.map(
        (one, member: number): IMirroredFrame =>
          mirrorFrame(
            reading,
            mirror,
            [...segments, "members", member, "frame"],
            one.frame,
          ),
      );
      return {
        turned: members.every(({ turned }): boolean => turned),
        frame: {
          ...frame,
          members: members.map((one, member: number) => ({
            frame: one.frame,
            weight: frame.members[member]!.weight,
          })),
        },
      };
    }
    case "aimed": {
      const from: IMirroredFrame = inner("from", frame.from);
      const { axis, upright, ...rest } = frame;
      const turn = (direction: typeof axis): typeof axis => (from.turned
        ? mirrorVector(mirror, direction, false)
        : direction);
      return {
        turned: from.turned,
        frame: {
          ...rest,
          from: from.frame,
          toward: inner("toward", frame.toward).frame,
          axis: turn(axis),
          ...(upright === undefined ? {} : { upright: { ...upright, axis: turn(upright.axis) } }),
        },
      };
    }
    case "projected": {
      const from: IMirroredFrame = inner("from", frame.from);
      return { frame: { ...frame, from: from.frame }, turned: from.turned };
    }
    case "held":
    case "delayed": {
      const named: IMirroredFrame = inner("frame", frame.frame);
      return { frame: { ...frame, frame: named.frame }, turned: named.turned };
    }
  }

  function inner(field: string, one: PlainFrame): IMirroredFrame {
    return mirrorFrame(reading, mirror, [...segments, field], one);
  }
}
