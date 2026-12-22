import { AutoMovieGeometryUnitStepOperations as Ease } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import type { ISupportInput } from "./ISupportInput";

/** One hand's straight fingers and the times at which it lies flat. */
interface IPalm {
  windows: readonly IAutoMovieMotionInterval[];
  from: readonly IAutoMovieJointPose[];
  to: readonly IAutoMovieJointPose[];
}

/**
 * Straighten the fingers of the hands while their palms lie on something.
 *
 * A hand opens from the start or from halfway since it last lay flat, and closes
 * again the same way.
 *
 * @param stated The bones that the postures move, which stay with them.
 */
export function prepareFlatPalms(
  { rig, joints, row, end }: Pick<ISupportInput, "rig" | "joints" | "row" | "end">,
  flat: Readonly<Record<AutoMovieHumanSide, readonly IAutoMovieMotionInterval[]>>,
  stated: ReadonlySet<AutoMovieHumanoidBone>,
): { knots: readonly number[]; read: (second: number) => readonly IAutoMovieJointPose[] } {
  const start: number = row.interval.start;
  const palms: IPalm[] = [];
  for (const side of ["left", "right"] as const) {
    if (!flat[side].length) continue;
    const thumb: readonly IAutoMovieJointPose[] = openPalmThumb(rig, side) ?? [];
    const open: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map();
    for (const [bone, axes] of Object.entries(handPreset(digitChains(side), "flat")))
      open.set(bone as AutoMovieHumanoidBone, { bone: bone as AutoMovieHumanoidBone, flexion: axes[0], abduction: axes[1], twist: axes[2] });
    for (const joint of thumb) open.set(joint.bone, joint);
    const to: readonly IAutoMovieJointPose[] = [...open.values()].filter(({ bone }): boolean => rig.parents.has(bone) && !stated.has(bone));
    palms.push({ to, windows: [...flat[side]].sort((a, b): number => a.start - b.start),
      from: to.map(({ bone }): IAutoMovieJointPose => joints.find((joint): boolean => joint.bone === bone)
        ?? { bone, flexion: 0, abduction: 0, twist: 0 }) });
  }
  function shareOf(windows: readonly IAutoMovieMotionInterval[], second: number): number {
    if (windows.some((window): boolean => window.start <= second && second <= window.end)) return 1;
    const next: number = windows.findIndex((window): boolean => second < window.start);
    const after: number | undefined = windows[next]?.start;
    const before: number | undefined = next < 0 ? windows.at(-1)!.end : windows[next - 1]?.end;
    const middle: number = after !== undefined && before !== undefined ? (before + after) / 2 : after === undefined ? end : start;
    const near: number = after !== undefined && (second > middle || before === undefined) ? after : before!;
    return Ease.smootherstep((second - middle) / (near - middle));
  }
  function read(second: number): readonly IAutoMovieJointPose[] {
    return palms.flatMap(({ windows, from, to }: IPalm): IAutoMovieJointPose[] => {
      const share: number = shareOf(windows, second);
      function mix(a: number | null | undefined, b: number | null | undefined): number {
        return (a ?? 0) + ((b ?? 0) - (a ?? 0)) * share;
      }
      return to.map((open: IAutoMovieJointPose, i: number): IAutoMovieJointPose => ({ bone: open.bone,
        flexion: mix(from[i]!.flexion, open.flexion), abduction: mix(from[i]!.abduction, open.abduction), twist: mix(from[i]!.twist, open.twist) }));
    });
  }
  return { read, knots: palms.flatMap(({ windows }: IPalm): number[] => windows.flatMap((window, i): number[] =>
    [window.start, window.end, ...(i ? [(windows[i - 1]!.end + window.start) / 2] : [])])) };
}
