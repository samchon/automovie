import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { relativeRotationVector } from "../clip/relativeRotationVector";
import type { ICutCarry } from "./ICutCarry";

/**
 * Let the rest of an interrupted action go on beneath the one that enters at the cut.
 *
 * The next action enters where the interrupted one would have ended. What the
 * interrupted one still has to move until then is laid over it, so the body goes
 * on from its place and its speed at the cut, and both movements come to their ends.
 *
 * @param props.source The interrupted action alone, as if nothing had cut it.
 * @param props.time The film second of the cut.
 * @param props.end The film second at which the interrupted action would have ended.
 * @param props.step The seconds between two poses that give a rate, positive.
 * @param props.carries Whether a joint goes on. The others stay as they are at the cut.
 * @returns What is laid over the next action at a number of seconds after the cut, null once it is over.
 */
export function prepareCutRemainder({ source, time, end, step, carries }: {
  source(second: number): ICutCarry.IPose;
  carries(bone: AutoMovieHumanoidBone): boolean;
  readonly time: number;
  readonly end: number;
  readonly step: number;
}): (elapsed: number) => ICutCarry | null {
  const last: ICutCarry.IPose = source(end);
  function left({ root }: ICutCarry.IPose) {
    return { place: V.subtract(root.position, last.root.position), turn: relativeRotationVector(last.root.rotation, root.rotation) };
  }
  return (elapsed) => {
    const second: number = time + elapsed;
    if (second >= end) return null;
    const from: number = Math.max(time, second - step), to: number = Math.min(end, second + step);
    const pose: ICutCarry.IPose = source(second);
    const now = left(pose), before = left(source(from)), after = left(source(to));
    return {
      joints: new Map([...last.joints].flatMap(([bone, stop]) => {
        const angles = pose.joints.get(bone);
        return angles && carries(bone) ? [[bone, angles.map((angle, i) => angle - stop[i]!)] as const] : [];
      })),
      root: {
        place: { value: now.place, rate: V.scale(V.subtract(after.place, before.place), 1 / (to - from)) },
        turn: { value: now.turn, rate: V.scale(V.subtract(after.turn, before.turn), 1 / (to - from)) },
      },
    };
  };
}
