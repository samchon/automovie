import type {
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { solidCycleCentre } from "../solid-cycle/solidCycleCentre";
import { solidCycleFoot } from "../solid-cycle/solidCycleFoot";
import { solidCycleRead } from "../solid-cycle/solidCycleRead";
import type { ISolidMeshMembershipLoop } from "./ISolidMeshMembershipLoop";

/**
 * Explain a failed reading against the unchanged polyline source.
 *
 * Reads no further surface jet and does not alter admission.
 */
export function solidMeshMembership(
  input: IAutoMovieSolidMesh.IFace,
  source: (u: number, v: number) => boolean,
  u: number,
  v: number,
): string {
  const loops: ISolidMeshMembershipLoop[] = input.loops.map(
    (
      loop: IAutoMovieSolidMesh.ILoop,
      index: number,
    ): {
      index: number;
      kind: IAutoMovieSolidMesh.ILoop["kind"];
      kept: boolean;
      centre: [number, number];
      foot: IAutoMovieSolidCycle.IFoot | null;
      edge: [number, number][];
    } => {
      const kept: boolean = solidCycleRead(
        loop,
        u,
        v,
        input.surface.period,
      );
      const foot: IAutoMovieSolidCycle.IFoot | null = kept
        ? null
        : solidCycleFoot(loop, u, v, input.surface.period);
      return {
        index,
        kind: loop.kind,
        kept,
        centre: solidCycleCentre(loop),
        foot,
        edge:
          foot === null
            ? []
            : [
                loop.chart[foot.segment]!,
                loop.chart[(foot.segment + 1) % loop.chart.length]!,
              ],
      };
    },
  );
  return JSON.stringify({
    query: [u, v],
    source: source(u, v),
    residual: false,
    stationDomain: [
      input.stations[0],
      input.stations[input.stations.length - 1],
    ],
    phaseDomain: [input.phases[0], input.phases[input.phases.length - 1]],
    period: input.surface.period,
    loops,
  });
}
