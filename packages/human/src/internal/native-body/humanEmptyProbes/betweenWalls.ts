import { readFacingHumanProbeWallGap } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { IHumanProbeWall, IHumanProbeWallGap } from "../../conic/AutoMovieHumanEmptyProbeWalls";

import type { IProbe } from "./IProbe";
import { span } from "./span";
import { round } from "./round";

/** Place one gap probe using the walls already prepared by the declaration. */
export function betweenWalls(
  name: string,
  a: IHumanProbeWall,
  b: IHumanProbeWall,
): IProbe {
  const [short, long] = span(a.family) <= span(b.family) ? [a, b] : [b, a];
  const station: number =
    (short.family.knots[0]! + short.family.knots.at(-1)!) / 2;
  const gap: IHumanProbeWallGap =
    readFacingHumanProbeWallGap(
      { wall: short, reflected: false },
      station,
      { wall: long, reflected: false },
    );
  const derivation: string = `between ${short.family.name} at the middle station ${round(station)} mm of its path and ${long.family.name} at ${round(gap.other)} mm, where its path comes nearest`;
  return gap.gap >= gap.required
    ? { type: "placed", name, derivation, point: gap.middle }
    : {
        type: "unplaced",
        name,
        derivation,
        reason: `the facing walls stand ${round(gap.gap)} mm apart, under the ${round(gap.required)} mm that twice the larger ring phase spacing requires`,
      };
}
