import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreLoftCapSource } from "../../geometry/AutoMovieCoreLoftCapSource";
import { AutoMovieCoreLoftJet } from "../../geometry/AutoMovieCoreLoftJet";
import { AutoMovieCoreLoftPoint } from "../../geometry/AutoMovieCoreLoftPoint";
import { AutoMovieCoreSolidVector } from "../../geometry/AutoMovieCoreSolidVector";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { axis } from "../loft/engineLoftChain/axis";
import { withSectionReading } from "../loft/withSectionReading";
import { sampler as loftJetSampler } from "../surface-frame/engineLoftJet/sampler";
import { sampler1 as loftJetSampler1 } from "../surface-frame/engineLoftJet/sampler1";
import type { ISolidSurfaceJet1 } from "./ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "./solidSurfaceJet1";

export function solidChainSurface(
  chain: IAutoMovieLoftChain,
): IAutoMovieResult<IAutoMovieSolidSurface, IAutoMovieGeometryError, null> {
  if (chain.solid !== undefined) {
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return surface.name === chain.name &&
      surface.orientation === chain.orientation
      ? { success: true, value: surface }
      : refuseGeometry("surface", "The solid surface's name or outward direction differs from its chain.");
  }
  if (!AutoMovieCoreLoftJet.carries(chain))
    return refuseGeometry("surface", "The chain does not carry an analytic surface jet.");

  // The outward sign at one regular point; a smooth closed tube keeps it
  // everywhere, since its normal never passes through zero.
  const first: number = chain.layers[0]!.y;
  const last: number = chain.layers[chain.layers.length - 1]!.y;
  const domain = AutoMovieCoreLoftCapSource.bounds(chain);
  const middle: number = (first + last) / 2;
  const middleJet = AutoMovieCoreLoftJet.at(chain, middle, 0);
  if (!middleJet.success) return middleJet;
  const j: IAutoMovieLoftSurfaceJet = middleJet.value;
  const normal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    j.s,
    j.t,
  );
  const size: number = Math.hypot(...normal);
  if (size <= 0)
    return refuseGeometry("surface", "The chain has no regular tangent plane at its middle station.");
  let sign: 1 | -1;
  if (chain.orientation !== undefined) {
    if (chain.orientation !== 1 && chain.orientation !== -1)
      return refuseGeometry("surface", "The chain has no supported outward orientation.");
    sign = chain.orientation;
  } else {
    const centre = axis(chain, middle);
    if (!centre.success) return centre;
    const out: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
      j.p,
      centre.value,
    );
    const facing: number = AutoMovieCoreSolidVector.dot(normal, out);
    if (Math.abs(facing) <= 0)
      return refuseGeometry("surface", "The middle station's radial direction cannot identify the outward normal.");
    sign = facing > 0 !== (chain.mirrored === true) ? 1 : -1;
  }

  let cachedPointStation: number = NaN;
  let cachedPointSampler: IAutoMovieResult<
    IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
    IAutoMovieGeometryError,
    null
  > | null = null;
  let cachedJetStation: number = NaN;
  let cachedJetSampler: ReturnType<typeof loftJetSampler> | null = null;
  let cachedJet1Station: number = NaN;
  let cachedJet1Sampler: ReturnType<typeof loftJetSampler1> | null = null;

  const value: IAutoMovieSolidSurface = {
    name: chain.name,
    period: 2 * Math.PI,
    domain,
    orientation: sign,
    point: (u, v) => {
      if (u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested point is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      if (cachedPointSampler === null || !Object.is(u, cachedPointStation)) {
        cachedPointStation = u;
        cachedPointSampler = AutoMovieCoreLoftPoint.sampler(chain, u);
      }
      return withSectionReading(
        cachedPointSampler,
        (read: IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>) =>
          read(v),
      );
    },
    jet: (u, v) => {
      if (u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested jet is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      if (cachedJetSampler === null || !Object.is(u, cachedJetStation)) {
        cachedJetStation = u;
        cachedJetSampler = loftJetSampler(chain, u);
      }
      if (!cachedJetSampler.success) return cachedJetSampler;
      const result = cachedJetSampler.value(v);
      if (!result.success) return result;
      const q = result.value;
      return {
        success: true,
        value: { p: q.p, u: q.s, v: q.t, uu: q.ss, uv: q.st, vv: q.tt },
      };
    },
  };
  solidSurfaceJet1.set(
    value,
    (
      u: number,
      v: number,
    ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
      if (u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested jet is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      if (cachedJet1Sampler === null || !Object.is(u, cachedJet1Station)) {
        cachedJet1Station = u;
        cachedJet1Sampler = loftJetSampler1(chain, u);
      }
      if (!cachedJet1Sampler.success) return cachedJet1Sampler;
      const result = cachedJet1Sampler.value(v);
      if (!result.success) return result;
      const q = result.value;
      return {
        success: true,
        value: { p: q.p, u: q.s, v: q.t },
      };
    },
  );
  return { success: true, value };
}
