import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanPathRunsJoints } from "../../kinematics/path-runs/humanPathRunsJoints";
import { humanPathRunsNearest } from "../../kinematics/path-runs/humanPathRunsNearest";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { humanArmSections } from "./humanArmSections";
import { humanCaliperRatios } from "./humanCaliperRatios";

type Site = readonly [number, AutoMovieVector2Tuple];

/**
 * Resolve each joint chord once on the immutable reference. The material
 * map transports its section when bones change length. The arm and hand
 * share the forearm axis but own disjoint intervals across the wrist band.
 */
export function resolveHumanArmSections(
  sections: readonly IAutoMovieHumanNativeFields.IArmSection[],
  original: IAutoMovieHumanF1.IAssembly,
  sources: ReadonlyMap<string, IAutoMovieViewPart>,
  armEnd: number,
): Map<string, Site[]> {
  humanArmSections(sections);
  const result = new Map<string, Site[]>();
  const paths = new Map<string, { axis: ReturnType<typeof humanConicLoftAxis>; length: number }>();
  for (const { bone, fraction, depth, breadth } of sections) {
    let family: IAutoMovieHumanConicLoft.IFamily;
    let start: readonly number[];
    let end: readonly number[];
    if (bone === "humerus" || bone === "forearm" || bone === "hand") {
      family = bone === "hand" ? original.body.hand : original.body.arm;
      start = original.frames.get(bone)!.origin;
      end = original.frames.get(bone === "humerus" ? "forearm" :
        bone === "forearm" ? "hand" : "middle.proximal")!.origin;
    } else {
      const [digit, segment] = bone.split(".");
      family = original.digits.find((item) => item.family.name === "finger." + digit)!.family;
      const order = digit === "thumb" ? ["metacarpal", "proximal", "distal"] :
        ["proximal", "middle", "distal"];
      const index = order.indexOf(segment!);
      start = family.centres[index]!;
      // The last path centre lies beyond the pad to carry the cap tangent.
      end = segment === "distal" ? original.point(digit + "Pad") : family.centres[index + 1]!;
    }
    const point: AutoMovieVector3Tuple = [0, 1, 2].map(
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
    if (bone === "forearm" && station > armEnd) family = original.body.hand;
    const source = sources.get(family.name)!;
    const rest = humanNativeCalipersRead(source, station);
    const sites = result.get(family.name) ?? [];
    sites.push([station, humanCaliperRatios({ depth, breadth }, rest)]);
    result.set(family.name, sites);
  }
  return result;
}
