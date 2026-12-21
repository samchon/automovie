import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNativeFields,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanPathRunsJoints } from "../../kinematics/path-runs/humanPathRunsJoints";
import { humanPathRunsNearest } from "../../kinematics/path-runs/humanPathRunsNearest";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { humanCaliperRatios } from "./humanCaliperRatios";
import { humanLegSections } from "./humanLegSections";

type Site = readonly [number, AutoMovieVector2Tuple];

/**
 * The continuous wall follows hip, knee, ankle and ball. Each toe starts
 * its own two-link chart. Project in the original bone frame so a change
 * of length transports the section with its material station.
 */
export function resolveHumanLegSections(
  sections: readonly IAutoMovieHumanNativeFields.ILegSection[],
  original: {
    point: IAutoMovieHumanF1.IAssembly["point"];
    body: Pick<IAutoMovieHumanF1.IBody, "leg">;
    digits: readonly Pick<IAutoMovieHumanF1.IDigit, "family">[];
  },
  sources: ReadonlyMap<string, IAutoMovieViewPart>,
): Map<string, Site[]> {
  humanLegSections(sections);
  const result = new Map<string, Site[]>();
  const paths = new Map<string, { axis: ReturnType<typeof humanConicLoftAxis>; length: number }>();
  for (const section of sections) {
    const { bone, fraction } = section;
    const [digit, link] = bone.split("toe.");
    const family = link === undefined ? original.body.leg :
      original.digits.find((item) => item.family.name === "toe." + digit)?.family;
    if (!family) throw new Error("Missing toe family for " + bone);
    const index = link === undefined ? ["femur", "tibia", "foot"].indexOf(bone) :
      link === "proximal" ? 0 : 1;
    const start = family.centres[index]!;
    // The final path centre carries the dome tangent beyond the skin.
    // Measure a distal fraction only as far as the anatomical pad.
    const end = link === "distal"
      ? original.point(digit + "toePad")
      : family.centres[index + 1]!;
    const point = [0, 1, 2].map(
      (i) => start[i]! + fraction * (end[i]! - start[i]!),
    ) as AutoMovieVector3Tuple;
    let path = paths.get(family.name);
    if (!path) {
      path = {
        axis: humanConicLoftAxis(family),
        length: humanPathRunsJoints(family.centres, family.halves).at(-1)!,
      };
      paths.set(family.name, path);
    }
    const station = humanPathRunsNearest(path.axis, path.length, point);
    const source = sources.get(family.name);
    if (!source) throw new Error("Missing section source for " + family.name);
    const rest = humanNativeCalipersRead(source, station);
    const sites = result.get(family.name) ?? [];
    sites.push([station, humanCaliperRatios(section, rest)]);
    result.set(family.name, sites);
  }
  for (const sites of result.values()) sites.sort(([a], [b]) => a - b);
  return result;
}
