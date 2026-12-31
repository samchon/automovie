import type { IClipPose } from "../../clip-fitting/IClipPose";
import type { IClipPoseRate } from "../../clip-fitting/IClipPoseRate";
import type { IArmPose } from "./measureArmMiss";

/**
 * Read the cubics between some keys of an arm that turns about the third axis, written out apart from the shipped readers.
 *
 * @param kept Numbers of the samples that are keys, rising.
 * @param law Gives the shoulder for an elbow, where it follows that one.
 */
export function readArmKeys(
  times: readonly number[],
  { kept, poses, rates }: {
    readonly kept: readonly number[];
    readonly poses: readonly IClipPose[];
    readonly rates: readonly IClipPoseRate[];
  },
  law?: (elbow: number) => number,
): (time: number) => IArmPose {
  return (time) => {
    const next: number = Math.max(1, kept.findIndex((index) => times[index]! >= time));
    const [from, to] = [kept[next - 1]!, kept[next]!];
    const [a, b, l, r] = [poses[from]!, poses[to]!, rates[from]!, rates[to]!];
    const span: number = times[to]! - times[from]!;
    const u: number = (time - times[from]!) / span;
    const read = (begin: number, leaves: number, end: number, arrives: number): number =>
      begin + u * (span * leaves + u * (3 * (end - begin) - span * (2 * leaves + arrives) +
        u * (2 * (begin - end) + span * (leaves + arrives))));
    // Both signs of the numbers of an attitude are one attitude, and the cubics take the nearer one.
    const sign: number = a.root[5]! * b.root[5]! + a.root[6]! * b.root[6]! < 0 ? -1 : 1;
    const half = (rate: IClipPoseRate): number => rate.turning[2]! / 2;
    const sine: number = read(a.root[5]!, half(l) * a.root[6]!, sign * b.root[5]!, sign * half(r) * b.root[6]!);
    const cosine: number = read(a.root[6]!, -half(l) * a.root[5]!, sign * b.root[6]!, -sign * half(r) * b.root[5]!);
    const placeOf = (axis: number): number =>
      read(a.root[axis]!, l.travel[axis]!, b.root[axis]!, (r.incomingTravel ?? r.travel)[axis]!);
    const turnOf = (joint: number): number =>
      read(a.values[joint]!, l.values[joint]!, b.values[joint]!, r.values[joint]!);
    const elbow: number = turnOf(1);
    return {
      x: placeOf(0),
      y: placeOf(1),
      turns: [(2 * Math.atan2(sine, cosine) * 180) / Math.PI, law === undefined ? turnOf(0) : law(elbow), elbow],
    };
  };
}
