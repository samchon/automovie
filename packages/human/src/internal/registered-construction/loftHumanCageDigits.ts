import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyLaw } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageSurface } from "./IHumanCageSurface";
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
  hand?: IHumanCageSurface,
): void {
  function digit(name: string, webHost?: IHumanCageSurface): number[] {
    const source: ReturnType<typeof humanCageSurface> = humanCageSurface(body, name, cage.surfaces);
    // Use the exposed shaft, joint and terminal sketches, leaving buried
    // attachment and pole controls to the web and four-quad tip.
    const sites: number[] = source.part.side.positive.knots
      .filter((k) => k.site.startsWith("shaft ") || k.site.startsWith("joint ") || k.site === "end")
      .map((k) => k.station);
    if (sites.length < 2) throw new RangeError(`Missing digit landmarks on ${name}`);
    const stations: number[] = humanCageStations(sites, 2);
    // The metacarpal midpoint lies in the palm. Replace its ring with
    // the web's tangent-matched midpoint, keeping the same band count.
    if (webHost) {
      stations.shift();
      // On wide palms (e.g. m1), the first remaining ring can still dip behind
      // the thumb port wall; advance stations[0] along the shaft until all 8
      // ring vertices clear the palm port outward by at least 2.5 mm.
      const port: number[] = cage.loops.get(`thumb.port.${side}`)!;
      const portCenter: AutoMovieVector3Tuple = [0, 0, 0];
      for (const id of port) {
        const p: AutoMovieVector3Tuple = cage.vertices[id]!.point;
        portCenter[0] += p[0] / port.length;
        portCenter[1] += p[1] / port.length;
        portCenter[2] += p[2] / port.length;
      }
      const armOrigin: AutoMovieVector3Tuple = webHost.part.axis.at(cage.vertices[port[0]!]!.station).origin;
      const outDir: AutoMovieVector3Tuple | null = V.unit(V.sub(portCenter, armOrigin));
      if (outDir !== null && stations.length >= 2) {
        const minClear = (st: number): number => {
          let best: number = Infinity;
          for (let k = 0; k < 8; ++k) {
            const proj: number = V.dot(V.sub(source.at(st, 2 * Math.PI * k / 8).point, portCenter), outDir);
            if (proj < best) best = proj;
          }
          return best;
        };
        const lo0: number = stations[0]!;
        const hi0: number = stations[1]!;
        if (minClear(lo0) < 2.5 && minClear(hi0) >= 2.5) {
          let lo: number = lo0;
          let hi: number = hi0;
          for (let iter = 0; iter < 12; ++iter) {
            const mid: number = (lo + hi) / 2;
            if (minClear(mid) < 2.5) lo = mid;
            else hi = mid;
          }
          stations[0] = Math.min(hi, lo0 + 0.75 * (hi0 - lo0));
        }
      }
    }
    const rings: number[][] = loftHumanCage(cage, stations, 8, source.at);
    cage.loops.set(name, rings[0]!);
    capHumanCage(cage, rings.at(-1)!, source.at(source.end, 0));
    if (webHost) bridgeHumanCageBranch(
      cage, webHost.surface, source.surface, cage.loops.get(`thumb.port.${side}`)!, rings[0]!, "thumb",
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
