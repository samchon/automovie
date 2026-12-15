import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";
import type { IHumanProbeWall } from "../../conic/empty-probe-walls/IHumanProbeWall";
import type { IHumanProbeWallGap } from "../../conic/empty-probe-walls/IHumanProbeWallGap";
import { readFacingHumanProbeWallGap } from "../../conic/empty-probe-walls/readFacingHumanProbeWallGap";
import { humanEmptyProbesRound } from "./humanEmptyProbesRound";
import { humanEmptyProbesSpan } from "./humanEmptyProbesSpan";

/** Place one gap probe using the walls already prepared by the declaration. */
export function humanEmptyProbesBetweenWalls(
  name: string,
  a: IHumanProbeWall,
  b: IHumanProbeWall,
): AutoMovieHumanEmptyProbes.IProbe {
  const [short, long] = humanEmptyProbesSpan(a.family) <= humanEmptyProbesSpan(b.family)
    ? [a, b]
    : [b, a];
  const station: number =
    (short.family.knots[0]! + short.family.knots.at(-1)!) / 2;
  const gap: IHumanProbeWallGap =
    readFacingHumanProbeWallGap({ wall: short, reflected: false }, station, {
      wall: long,
      reflected: false,
    });
  const derivation: string = `between ${short.family.name} at the middle station ${humanEmptyProbesRound(station)} mm of its path and ${long.family.name} at ${humanEmptyProbesRound(gap.other)} mm, where its path comes nearest`;
  return gap.gap >= gap.required
    ? { type: "placed", name, derivation, point: gap.middle }
    : {
        type: "unplaced",
        name,
        derivation,
        reason: `the facing walls stand ${humanEmptyProbesRound(gap.gap)} mm apart, under the ${humanEmptyProbesRound(gap.required)} mm that twice the larger ring phase spacing requires`,
      };
}
