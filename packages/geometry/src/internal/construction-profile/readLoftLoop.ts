import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
} from "@automovie/interface";

import type { IJoinedLoftSections } from "./IJoinedLoftSections";
import type { ILoftLoop } from "./ILoftLoop";
import type { ILoftOutline } from "./ILoftOutline";
import { joinLoftSections } from "./joinLoftSections";
import { prepareLoftOutline } from "./prepareLoftOutline";

/** Give the sections and guides of a loop one shared phase, or tell what the loop lacks. */
export function readLoftLoop(
  loop: IAutoMovieConstructionLoft.ILoop,
): ILoftLoop | string {
  const { sections } = loop;
  const stations: number[] = sections.map((s): number => 1000 * s.station);
  if (
    stations.length < 2 ||
    stations.some((s, i): boolean => i > 0 && !(s > stations[i - 1]!))
  )
    return "at least two sections by increasing station required";
  for (const [i, { outline }] of sections.entries())
    if (
      outline.length < 1 ||
      outline.length === 2 ||
      (outline.length === 1 && i > 0 && i + 1 < stations.length)
    )
      return "an outline has at least three knots, or one at the first or last section";
  if (sections.every((section): boolean => section.outline.length === 1))
    return "one section needs an outline";
  const joined: IJoinedLoftSections | string = joinLoftSections(sections);
  if (typeof joined === "string") return joined;
  const outlines: ILoftOutline[] = joined.sections.map(
    ({ knots, phases }): ILoftOutline => {
      if (knots.length > 1) return prepareLoftOutline(knots, phases);
      const point: AutoMovieVector2Tuple = [
        1000 * knots[0]!.point[0],
        1000 * knots[0]!.point[1],
      ];
      return {
        phases: [],
        corners: [],
        at: (): ReturnType<ILoftOutline["at"]> => [point, [0, 0], [0, 0]],
      };
    },
  );
  const { joints, marks } = joined;
  const guides: ILoftLoop.IGuide[] = [];
  for (const { mark, points } of loop.guides ?? []) {
    const index: number = marks.indexOf(mark);
    if (index < 0) return `no section carries the guided mark ${mark}`;
    const joint: number = joints[index]!;
    if (guides.some((other): boolean => other.joint === joint))
      return `the mark ${mark} has two guides`;
    const passed: Set<number> = new Set(stations);
    for (const { station } of points) {
      const at: number = 1000 * station;
      if (!(at > stations[0]! && at < stations.at(-1)!) || passed.has(at))
        return "a guide's stations lie inside the loop, once each and between its sections";
      passed.add(at);
    }
    guides.push({
      joint,
      before: joint - (index > 0 ? joints[index - 1]! : joints.at(-1)! - 1),
      after: (joints[index + 1] ?? joints[0]! + 1) - joint,
      points: points.map(({ station, point }) => ({
        station: 1000 * station,
        point: [1000 * point[0], 1000 * point[1]],
      })),
    });
  }
  return {
    stations,
    outlines,
    corners: distinctPhases(outlines.flatMap((outline) => outline.corners)),
    knots: distinctPhases([
      ...joints,
      ...outlines.flatMap((outline) => outline.phases),
    ]),
    guides,
  };
}

/** Sort phases and keep one of those equal within their rounding. */
function distinctPhases(phases: readonly number[]): number[] {
  const kept: number[] = [];
  for (const phase of [...phases].sort((a, b): number => a - b))
    if (kept.length === 0 || phase - kept.at(-1)! > 64 * Number.EPSILON)
      kept.push(phase);
  return kept;
}
