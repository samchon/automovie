import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionComposedEnd,
} from "../../geometry/construction/IAutoMovieConstructionComposedEnd";
import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { refuseGeometry } from "../geometry-result/refuseGeometry";

export function sectionConstructionComposedEnd(
  name: string,
  surface: IAutoMovieSolidSurface,
  cut: IAutoMovieConstructionSkinCut.ICut,
  into: 1 | -1,
  samples: number,
): IAutoMovieResult<IAutoMovieConstructionComposedEnd.ISection, IAutoMovieGeometryError, null> {
  /** The skin at a root of the cut, which has often read it there. */
  const skinAt = (
    { station, skin }: IAutoMovieConstructionSkinCut.IStationJet, psi: number,
  ): ReturnType<IAutoMovieSolidSurface["jet"]> =>
    skin === undefined ? surface.jet(station, psi) : { success: true, value: skin };
  let sum: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 0; k < samples; ++k) {
    const psi: number = (2 * Math.PI * k) / samples;
    const root = cut.at(psi);
    if (!root.success) return root;
    const sampled = skinAt(root.value, psi);
    if (!sampled.success) return sampled;
    const along = AutoMovieGeometrySolidVector.unit(sampled.value.u);
    if (along !== null)
      sum =
        AutoMovieGeometrySolidVector.add(sum, AutoMovieGeometrySolidVector.scale(along, into));
  }
  const axis: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    sum,
  );
  if (axis === null)
    return refuseGeometry("construction", `the stations of ${name} have no mean direction across its section`);
  const section: IAutoMovieConstructionComposedEnd.ISection = {
    name,
    axis,
    at(
      psi: number,
    ): ReturnType<IAutoMovieConstructionComposedEnd.ISection["at"]> {
      const root = cut.at(psi);
      if (!root.success) return root;
      const { first: slope, second: bend } = root.value;
      const sampled = skinAt(root.value, psi);
      if (!sampled.success) return sampled;
      const j: IAutoMovieSolidSurface.IJet = sampled.value;
      return {
        ...sampled,
        value: {
          point: j.p,
          first: AutoMovieGeometrySolidVector.add(
            AutoMovieGeometrySolidVector.scale(j.u, slope),
            j.v,
          ),
          second: AutoMovieGeometrySolidVector.combine([
            [slope * slope, j.uu],
            [2 * slope, j.uv],
            [1, j.vv],
            [bend, j.u],
          ]),
        },
      };
    },
  };
  return { success: true, value: section };
}
