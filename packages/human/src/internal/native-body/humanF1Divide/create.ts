import type { AutoMovieHumanF1Divide } from "../../../generation/AutoMovieHumanF1Divide";

import type { V } from "./V";
import type { ISurface } from "./ISurface";

type IEnd = AutoMovieHumanF1Divide.IEnd;

type IDigit = AutoMovieHumanF1Divide.IDigit;

type ILandmarked = AutoMovieHumanF1Divide.ILandmarked;

type IInput = AutoMovieHumanF1Divide.IInput;

export function create(input: IInput): ISurface[] {
  const { parts } = input;
  // A landmark surface divides inside the ball about its joint and, past it, inside the tube about its part's path.
  function tubed(p: V, path: readonly V[]): number {
    let least: number = Infinity;
    for (let i: number = 0; i + 1 < path.length; ++i) {
      const [a, e]: V[] = [path[i]!, sub(path[i + 1]!, path[i]!)];
      // The last stretch runs on past its end: the part's skin goes on to its tip along it.
      const t: number = Math.max(
        0,
        Math.min(
          i + 2 === path.length ? Infinity : 1,
          dot(sub(p, a!), e!) / (dot(e!, e!) || 1),
        ),
      );
      least = Math.min(least, Math.hypot(p[0] - a![0] - t * e![0], p[1] - a![1] - t * e![1], p[2] - a![2] - t * e![2]));
    }
    return least;
  }
  function landmarked(name: string, group: string, near: string[], surface: ILandmarked): ISurface {
    return ({
    name,
    group,
    near,
    far: [surface.part],
    side: surface.side,
    within: (p: V): boolean => Math.hypot(...sub(p, surface.centre)) < surface.reach || tubed(p, surface.path) < surface.tube,
    anchor: surface.centre,
    reach: surface.reach,
  });
  }
  const out: ISurface[] = [
    landmarked("armscye", "shoulder", [parts.trunk], input.armscye),
  ];
  if (input.mammary !== undefined) out.push(landmarked("mammary", "chest", [parts.trunk], input.mammary));
  if (input.ear !== undefined) out.push(landmarked("ear.root", "ear", [parts.trunk], input.ear));
  // The hand: the arm's end plane, and the surface at the thumb's root.
  out.push({
    name: "wrist",
    group: "hand",
    near: [parts.arm],
    far: [parts.hand],
    side: plane(input.ends.wrist.point, input.ends.wrist.normal),
    anchor: input.ends.wrist.point,
    reach: ROW_MM,
  });
  out.push(
    landmarked(
      "thumb.root",
      "hand",
      [parts.hand, ...input.fingers.map((d: IDigit): string => d.part)],
      input.thumb,
    ),
  );

  function row(digits: readonly IDigit[], parent: string, end: IEnd, up: V, label: string): void {
    const axes: V[] = digits.map((d: IDigit): V =>
      unit(sub(d.second, d.first)),
    );
    out.push({
      name: "heads." + label,
      group: label,
      near: [parent],
      far: digits.map((d: IDigit): string => d.part),
      side: plane(end.point, end.normal),
      anchor: end.point,
      reach: ROW_MM,
    });
    for (let i: number = 0; i + 1 < digits.length; ++i) {
      const [a, b]: IDigit[] = [digits[i]!, digits[i + 1]!];
      const centre: V = middle(a!.first, b!.first);
      out.push({
        name: `web.${a!.part}.${b!.part}`,
        group: label,
        near: [a!.part],
        far: [b!.part],
        side: plane(
          centre,
          toward(
            cross(unit(add(axes[i]!, axes[i + 1]!)), up),
            sub(b!.first, a!.first),
          ),
        ),
        anchor: centre,
        reach: WEB_MM,
      });
    }
  }
  row(
    input.fingers,
    parts.hand,
    input.ends.hand,
    unit(
      cross(
        sub(input.fingers.at(-1)!.first, input.wrist),
        sub(input.fingers[0]!.first, input.wrist),
      ),
    ),
    "hand",
  );
  row(input.toes, parts.leg, input.ends.foot, input.sole, "foot");

  // The hip and the crotch.
  const level: number = (input.hip[1] + input.foot) / 2;
  out.push({
    name: "hip",
    group: "hip",
    near: [parts.trunk],
    far: [parts.leg],
    side: plane([0, level, 0], [0, -1, 0]),
    anchor: [0, level, input.hip[2]],
    reach: 200,
  });
  out.push({
    name: "crotch",
    group: "hip",
    near: [parts.twin],
    far: [parts.leg],
    side: plane([0, 0, 0], [0, 0, 1]),
    anchor: [0, input.foot, 0],
    reach: 120,
  });
  return out;
}

/*
 * How far from a row's or the hand's joint its planes divide skin, mm: past the widest hand's and foot's half breadth.
 */
const ROW_MM: number = 60;

/*
 * How far from the midpoint of two knuckles their web's plane divides skin, mm: half `ROW_MM`.
 */
const WEB_MM: number = 30;

function sub(a: V, b: V): V {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add(a: V, b: V): V {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function dot(a: V, b: V): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: V, b: V): V {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: V): V {
  const l: number = Math.hypot(a[0], a[1], a[2]);
  if (l <= 0) throw new Error("divide: a direction has no length");
  return [a[0] / l, a[1] / l, a[2] / l];
}

function middle(a: V, b: V): V {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

function plane(point: V, normal: V): ((p: V) => number) {
  const n: V = unit(normal);
  return (p: V): number => dot(sub(p, point), n);
}

function toward(normal: V, direction: V): V {
  return (dot(normal, direction) > 0
    ? normal
    : [-normal[0], -normal[1], -normal[2]]);
}
