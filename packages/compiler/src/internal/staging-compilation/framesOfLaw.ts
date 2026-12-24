import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IRootCurves } from "./IRootCurves";
import { WORLD } from "./WORLD";
import { rigidFrame } from "./rigidFrame";

/**
 * Write the frames of an influence for physics.
 *
 * A frame on a link that physics moves stays a frame on that link. One between such frames, or beside one, is
 * made of them, so that physics reads it in the state that it has just found and hands its push on to them.
 * Any other frame gets its finished movement.
 *
 * @param carries Whether physics moves a link.
 * @param follows For each frame, whether it is made of others there. `followsFrame` tells whether it can be.
 */
export function framesOfLaw(
  frames: readonly IAutoMovieResolvedFrame[],
  carries: (link: IAutoMovieResolvedFrameFixed) => boolean,
  follows: readonly boolean[],
): ILawFrames {
  type IWriter = (curves: readonly IRootCurves[]) => IFrame;
  const { prepareCompose } = AutoMovieGeometryRigidTransform;
  const moving: IAutoMovieResolvedFrame[] = [];

  function track(
    frame: IAutoMovieResolvedFrame,
    inside: IAutoMovieRigidTransform | null,
  ): IWriter {
    const place: number = moving.push(frame) - 1;
    return (curves): IFrame => {
      const own: IFrame = { type: "moves", move: curves[place]! };
      return inside === null
        ? own
        : { type: "made", members: [{ frame: own, weight: 1 }], at: inside };
    };
  }
  /** @param inside A frame in this one, which is written in its place, or `null` for itself. */
  function write(
    frame: IAutoMovieResolvedFrame,
    inside: IAutoMovieRigidTransform | null,
    isMade: boolean,
  ): IWriter {
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
    if (rigid !== null && carries(rigid)) {
      const { body, link, transform } = rigid;
      const own: IFrame = {
        type: "link",
        body,
        link,
        at: inside === null ? transform : prepareCompose(transform)(inside),
      };
      return () => own;
    }
    if (
      rigid !== null ||
      frame.type !== "derived" ||
      !isMade ||
      !reaches(frame, carries)
    )
      return track(frame, inside);
    const { rule, of } = frame;
    if (rule.type === "offset") {
      const { by: { position, rotation }, shift } = rule;
      const at: IAutoMovieRigidTransform = {
        position: AutoMovieGeometryVector3.add(position, {
          x: shift?.x ?? 0,
          y: shift?.y ?? 0,
          z: shift?.z ?? 0,
        }),
        rotation,
      };
      return write(
        of[0]!,
        inside === null ? at : prepareCompose(at)(inside),
        true,
      );
    }
    if (rule.type !== "between") return track(frame, inside);
    const members: readonly { readonly own: IWriter; readonly weight: number }[] = rule.members.flatMap((
      { weight },
      index,
    ) =>
      (weight === 0 ? [] : [{ own: write(of[index]!, null, true), weight }]));
    return (curves): IFrame => ({
      type: "made",
      members: members.map(({ own, weight }) => ({
        frame: own(curves),
        weight,
      })),
      at: inside ?? WORLD.at,
    });
  }
  const writers: readonly IWriter[] = frames.map((frame, index) =>
    write(frame, null, follows[index]!),
  );
  return { moving, write: (curves) => writers.map((own) => own(curves)) };
}

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

/** The frames of an influence as physics takes them. */
interface ILawFrames {
  /** The frames whose finished movement is needed. */
  readonly moving: readonly IAutoMovieResolvedFrame[];

  /** Write all of them, with the curves of `moving` in the same order. */
  readonly write: (curves: readonly IRootCurves[]) => readonly IFrame[];
}

/** Whether one of the links of which a frame is made is moved by physics. */
function reaches(
  frame: IAutoMovieResolvedFrame,
  carries: (link: IAutoMovieResolvedFrameFixed) => boolean,
): boolean {
  if (frame.type === "fixed") return carries(frame);
  return frame.type === "derived" &&
    frame.of.some((one) => reaches(one, carries));
}
