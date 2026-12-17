import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { HUMAN_SIGNATURE_CONTACT } from "./HUMAN_SIGNATURE_CONTACT";
import { HUMAN_SIGNATURE_SLIDE } from "./HUMAN_SIGNATURE_SLIDE";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/**
 * Whether a foot bears on a floor at a height: its lowest sole socket is
 * within `CONTACT` of the floor and moves over it slower than `SLIDE`. A
 * swinging foot passes as little as 13 mm over the floor at mid-swing (Winter
 * 1992, Phys Ther 72:45, the minimum toe clearance), so height alone would
 * count it as a contact; a bearing foot is still.
 */
export function prepareHumanSignatureBearing(
  reader: IAutoMovieMotionHumanSignature.IReader,
  side: AutoMovieHumanSide,
  floor: number = 0,
  origin?: number,
): (t: number) => boolean {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const { body, motion }: IAutoMovieMotionHumanSignature.IReader = reader;
  const placed: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  function sockets(t: number): IAutoMovieVector3[] {
    return placed(bones(t)).map(
      (s: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 => s.point,
    );
  }
  const h: number = 1 / 120;
  return (t: number): boolean => {
    const here: IAutoMovieVector3[] = sockets(t);
    let low: number = 0;
    for (let i: number = 0; i < here.length; ++i)
      if (here[i]!.y < here[low]!.y) low = i;
    if (here[low]!.y - floor > HUMAN_SIGNATURE_CONTACT) return false;

    // The same socket a moment either side, so a heel handing the load to
    // the ball does not read as a slide.
    const k: number =
      origin === undefined ? 0 : Math.round((t - origin) * 120);
    const on: boolean =
      origin !== undefined && k >= 1 && origin + k / 120 === t;
    const start: number = Math.max(0, on ? origin! + (k - 1) / 120 : t - h);
    const end: number = Math.min(
      motion.end,
      on ? origin! + (k + 1) / 120 : t + h,
    );
    const a: IAutoMovieVector3 = sockets(start)[low]!;
    const b: IAutoMovieVector3 = sockets(end)[low]!;
    const span: number = end - start;
    return span <= 0 ||
      Math.hypot(b.x - a.x, b.z - a.z) / span <= HUMAN_SIGNATURE_SLIDE;
  };
}
