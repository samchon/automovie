import type { IAutoMovieHumanBodyLaw, IAutoMovieSolidSurface } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { bridgeHumanCageBranch } from "./bridgeHumanCageBranch";
import { capHumanCage } from "./capHumanCage";
import { humanCageStations } from "./humanCageStations";
import { humanCageSurface } from "./humanCageSurface";
import { loftHumanCage } from "./loftHumanCage";

export function loftHumanCageDigits(
  cage: IHumanCage,
  body: IAutoMovieHumanBodyLaw.IDefinition,
  side: "left" | "right",
  palm: number[],
  hand?: IAutoMovieSolidSurface,
): void {
  function digit(name: string, webHost?: IAutoMovieSolidSurface): number[] {
    const source: ReturnType<typeof humanCageSurface> = humanCageSurface(body, name);
    // Use the exposed shaft, joint and terminal sketches, leaving buried
    // attachment and pole controls to the web and four-quad tip.
    const sites: number[] = source.part.side.positive.knots
      .filter((k) => k.site.startsWith("shaft ") || k.site.startsWith("joint ") || k.site === "end")
      .map((k) => k.station);
    if (sites.length < 2) throw new RangeError(`Missing digit landmarks on ${name}`);
    const stations: number[] = humanCageStations(sites, 2);
    // The metacarpal midpoint lies in the palm. Replace its ring with
    // the web's tangent-matched midpoint, keeping the same band count.
    if (webHost) stations.shift();
    const rings: number[][] = loftHumanCage(cage, stations, 8, source.at);
    cage.loops.set(name, rings[0]!);
    capHumanCage(cage, rings.at(-1)!, source.at(source.end, 0));
    if (webHost) bridgeHumanCageBranch(
      cage, webHost, source.surface, cage.loops.get(`thumb.port.${side}`)!, rings[0]!, "thumb",
    );
    return rings[0]!;
  }
  const roots: number[][] = hand
    ? ["index", "middle", "ring", "little"].map((name) => digit(`finger.${side}.${name}`))
    : [1, 2, 3, 4, 5].map((number) => digit(`toe.${side}.${number}`));
  const web: number[] = branchHumanCage(cage, roots, false);
  cage.loops.set(`${hand ? "hand" : "foot"}.${side}.web`, web);
  bridgeHumanCage(cage, palm, web);
  if (hand) digit(`thumb.${side}`, hand);
}
