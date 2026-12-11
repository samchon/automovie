import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieLoftChain,
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineSolidCycle } from "../../geometry/AutoMovieEngineSolidCycle";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { createConstructionSkinCut } from "../construction-skin/createConstructionSkinCut";
import { planeConstructionSplitCompose } from "../construction-split/planeConstructionSplitCompose";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import type { IConstructionSplitBoundary } from "./IConstructionSplitBoundary";

/**
 * Prepare a split's cut on the host's original chart.
 *
 * A plane intersects the regular layers; a station arch starts at the facing
 * end. Every sampled root is admitted against the station bracket and the kept
 * host face. The caller publishes and tessellates the native face.
 */
export function createConstructionSplitBoundary(
  declared: IAutoMovieConstructionSplit.IHostCut | IAutoMovieConstructionSplit.IHostArch,
  face: IAutoMovieSolidBody.IFace,
  chain: IAutoMovieLoftChain,
  basis: IAutoMovieConstructionSplitCompose.IBasis | null,
  out: 1 | -1,
  count: number,
): IAutoMovieResult<IConstructionSplitBoundary, IAutoMovieGeometryError, null> {
  const host: IAutoMovieSolidSurface = face.surface;
  const stations: number[] = chain.layers
    .map((layer: IAutoMovieLoftChain.ILayer): number => layer.y)
    .filter(
      (s: number): boolean =>
        (host.domain === undefined ||
          (s >= host.domain[0] && s <= host.domain[1])) &&
        s !== chain.pole?.source?.station &&
        s !== chain.opposite?.source?.station,
    );
  const into: 1 | -1 = out === 1 ? -1 : 1;
  const lo: number = stations[0]!;
  const hi: number = stations.at(-1)!;
  const planar: boolean = "plane" in declared;
  let normal: AutoMovieVector3Tuple;
  let read: (phase: number) => [number, number, number];
  if ("plane" in declared) {
    if (declared.frame === "host" && basis === null)
      return refuseGeometry("construction", "the host end section has no frame");
    const plane: IAutoMovieConstructionSkinCut.IPlane | null = planeConstructionSplitCompose(
      declared.plane,
      declared.frame === "tree" ? null : basis,
    );
    if (plane === null) return refuseGeometry("construction", "the host cut has no plane normal");
    const cut: IAutoMovieResult<IAutoMovieConstructionSkinCut.ICut, IAutoMovieGeometryError, null> = createConstructionSkinCut(
      {
        surface: host,
        stations,
        into,
        planes: [plane],
        samples: count,
      },
    );
    if (!cut.success) return cut;
    normal = AutoMovieEngineSolidVector.scale(plane.normal, -1);
    read = cut.value.at;
  } else {
    if (basis === null) return refuseGeometry("construction", "the host end section has no frame");
    const peak: number =
      declared.riseMetres * CONSTRUCTION_VIEWS_SCALE;
    if (peak <= 0 || peak >= hi - lo)
      return refuseGeometry("construction", "the host arch reaches outside the regular host stations");
    const origin: number = out === -1 ? lo : hi;
    const height: number = into * peak;
    normal = basis.z;
    read = (phase: number): [number, number, number] => {
      const offset: number = phase - declared.originPhase;
      const t: number = offset - Math.PI * Math.round(offset / Math.PI);
      const s: number = Math.sin(t);
      const c: number = Math.cos(t);
      return [
        origin + height * s ** 4,
        4 * height * s ** 3 * c,
        4 * height * s ** 2 * (3 * c ** 2 - s ** 2),
      ];
    };
  }
  const cycles: IAutoMovieSolidCycle.ICycle[] = face.cycles.map(
    AutoMovieEngineSolidCycle.copy,
  );
  const source: IAutoMovieSolidBody.IFace["sourceAtlas"] = face.sourceAtlas;

  /** Admit every accessed root against the bracket and previously kept face. */
  const at = (phase: number): [number, number, number] => {
    const result: [number, number, number] = read(phase);
    const s: number = result[0];
    if (
      (planar ? s <= lo || s >= hi : s < lo || s > hi) ||
      // A root or rate that overflows leaves the regular host.
      result.some((value: number): boolean => Math.abs(value) === Infinity) ||
      (source !== undefined && !source.atlas.kept(source.face, s, phase)) ||
      !cycles.every((cycle: IAutoMovieSolidCycle.ICycle): boolean =>
        AutoMovieEngineSolidCycle.held(cycle, s, phase, host.period),
      )
    )
      throw new AutoMovieEngineLoftAdmissionError(
        `the host cut at station ${s} mm, phase ${phase} rad leaves the retained regular host`,
      );
    return result;
  };
  for (let i: number = 0; i < count; ++i) at((2 * Math.PI * i) / count);

  return {
    success: true,
    value: {
      normal,
      out,
      at: (phase: number): number => at(phase)[0],
      surface: {
        name: host.name,
        orientation: host.orientation,
        /**
         * Apply the chain rule to the single chart change `(s, v) -> (s +
         * rho(v), v)`.
         */
        jet: (s: number, phase: number): IAutoMovieSolidSurface.IJet => {
          const [rho, d, dd]: [number, number, number] = at(phase);
          const u: number = s + rho;
          if (u < lo || u > hi)
            throw new AutoMovieEngineLoftAdmissionError(
              `the host cut chart at station ${u} mm leaves [${lo}, ${hi}] mm`,
            );
          const j: IAutoMovieSolidSurface.IJet = host.jet(u, phase);
          return {
            ...j,
            v: AutoMovieEngineSolidVector.combine([
              [1, j.v],
              [d, j.u],
            ]),
            uv: AutoMovieEngineSolidVector.combine([
              [1, j.uv],
              [d, j.uu],
            ]),
            vv: AutoMovieEngineSolidVector.combine([
              [1, j.vv],
              [2 * d, j.uv],
              [d * d, j.uu],
              [dd, j.u],
            ]),
          };
        },
      },
    },
  };
}
