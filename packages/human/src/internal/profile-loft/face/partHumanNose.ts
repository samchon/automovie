import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanNasalSection } from "./IHumanNasalSection";
import type { IHumanNose } from "./IHumanNose";

/** The smallest multiple of four retaining the poles and turns of at most twenty degrees. */
const OVAL = Array.from({ length: 20 }, (_, i) => {
  const angle = Math.PI * i / 10;
  return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)] as const;
});

interface IBody {
  readonly sections: readonly IHumanNasalSection[];
  readonly ends: readonly [behind: number, front: number];
}

type Parts = Readonly<Record<"nose" | "noseTip" | "noseWing" | "noseRim" | "columella", IHumanSkinSketch>> &
  Partial<Readonly<Record<"noseWing.right" | "noseRim.right", IHumanSkinSketch>>>;

type Course = Pick<Parts, "nose" | "noseWing" | "noseWing.right" | "columella">;

/** Carry the full ridge and tip through one section sequence on the head grid. */
export function partHumanNose(
  nose: IHumanNose,
  detail: number,
  ridge: readonly IHumanNasalSection[],
  tip: readonly IHumanNasalSection[],
  start: AutoMovieVector2Tuple,
  end: AutoMovieVector2Tuple,
  septum: IBody,
  left: IBody,
  right: IBody | undefined,
  drawing: "course",
): Course;

/**
 * Part the measured nasal course at the turn into the lobule. The overlap
 * runs from the tangent section through the next two angular stations.
 * Both buried ends close inside the other solid. The outer stations,
 * including pronasale and the return under the tip, keep their positions.
 */
export function partHumanNose(
  nose: IHumanNose,
  detail: number,
  ridge: readonly IHumanNasalSection[],
  tip: readonly IHumanNasalSection[],
  start: AutoMovieVector2Tuple,
  end: AutoMovieVector2Tuple,
  septum: IBody,
  left: IBody,
  right?: IBody,
): Parts;
export function partHumanNose(
  { place, half }: IHumanNose,
  detail: number,
  ridge: readonly IHumanNasalSection[],
  tip: readonly IHumanNasalSection[],
  start: AutoMovieVector2Tuple,
  end: AutoMovieVector2Tuple,
  septum: IBody,
  left: IBody,
  right?: IBody,
  drawing?: "course",
): Parts | Course {
  const axis = ({ profile }: IHumanNasalSection): number =>
    (profile[0]![1] + profile[profile.length / 2]![1]) / 2;
  const pole = (section: IHumanNasalSection): AutoMovieVector3Tuple =>
    place(0, axis(section), section.level);
  const project = ({ level, profile }: IHumanNasalSection): AutoMovieVector3Tuple[] =>
    profile.map(([left, ahead]) => place(left, ahead, level));
  const inset = (section: IHumanNasalSection, share: number): IHumanNasalSection => {
    const centre = axis(section);
    return {
      level: section.level,
      profile: section.profile.map(([left, ahead]): AutoMovieVector2Tuple =>
        [left * (1 - share), ahead + share * (centre - ahead)]),
    };
  };
  const transverse = ({ level, profile }: IHumanNasalSection): AutoMovieVector3Tuple[] =>
    profile.map(([aside, out]) => place(aside, level, out));
  const centre = ({ level, profile }: IHumanNasalSection, ahead: number = level): AutoMovieVector3Tuple =>
    place((profile[0]![0] + profile[profile.length / 2]![0]) / 2, ahead,
      (profile[0]![1] + profile[profile.length / 2]![1]) / 2);
  const body = ({ sections, ends }: IBody): IHumanSkinSketch => ({
    detail,
    start: centre(sections[0]!, ends[0]),
    end: centre(sections.at(-1)!, ends[1]),
    rows: sections.map(transverse),
  });
  if (drawing === "course") return {
    nose: {
      detail, half,
      start: place(0, ...start),
      rows: [...ridge, ...tip].map(project),
      end: place(0, ...end),
    },
    columella: body(septum),
    noseWing: body(left),
    ...(right && { "noseWing.right": body(right) }),
  };
  // Two full sections straddle the contact. The opposite operand
  // withdraws inside each one before closing on the median plane.
  const nose: IHumanSkinSketch = {
    detail, half,
    start: place(0, ...start),
    rows: [...ridge, tip[0]!, tip[1]!, inset(tip[2]!, 0.025), inset(tip[3]!, 0.55)].map(project),
    end: pole(tip[4]!),
  };
  const noseTip: IHumanSkinSketch = {
    detail,
    start: pole(ridge.at(-1)!),
    rows: [inset(tip[0]!, 0.55), inset(tip[1]!, 0.025), ...tip.slice(2)].map(project),
    end: place(0, ...end),
  };
  const rim = ({ sections }: IBody): IHumanSkinSketch => ({
    detail,
    start: centre(sections[0]!),
    end: centre(sections.at(-1)!),
    rows: sections.slice(1, -1).map((section, i) =>
      transverse(roll(section, i === 0 || i === sections.length - 3))),
  });
  return {
    nose, noseTip,
    columella: body(septum),
    noseWing: body(left),
    noseRim: rim(left),
    ...(right && { "noseWing.right": body(right), "noseRim.right": rim(right) }),
  };
}

/**
 * Follow the lateral lower quadrant of each fitted wing. Its cross section
 * is perpendicular to the alar course in the nasal frame. At either end
 * the roll dives into the cheek and lobule. The passage cuts the medial
 * face of the result, leaving the septum and the sill independent.
 *
 * ESTIMATE: the rolled edge takes three quarters of the blade radius.
 * Four fifths of that radius are buried under the free edge.
 */
function roll(section: IHumanNasalSection, taper: boolean): IHumanNasalSection {
  const { level, profile } = section;
  const outside = profile[0]!;
  const inside = profile[profile.length / 2]!;
  const edge = profile[profile.length / 4 - 1]!;
  const radius = 0.75 * (outside[0] - edge[0]);
  const left = taper ? (outside[0] + inside[0] + 2 * edge[0]) / 4 : edge[0];
  const down = taper ? (outside[1] + inside[1] + 2 * edge[1]) / 4 : edge[1];
  return {
    level,
    profile: OVAL.map(([lateral, out]): AutoMovieVector2Tuple =>
      [left + lateral * radius, down + (out - 0.8) * radius]),
  };
}
