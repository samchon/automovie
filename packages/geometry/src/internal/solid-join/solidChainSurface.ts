import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryLoftCapSource } from "../../geometry/loft/AutoMovieGeometryLoftCapSource";
import { AutoMovieGeometryLoftJet } from "../../geometry/loft/AutoMovieGeometryLoftJet";
import { AutoMovieGeometryLoftPoint } from "../../geometry/loft/AutoMovieGeometryLoftPoint";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSectionNative } from "../../geometry/loft/IAutoMovieLoftSectionNative";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { center } from "../loft/engineLoftChain/center";
import { prepareStationReaders } from "../loft/prepareStationReaders";
import type { ISurfaceJet1 } from "../surface-frame/engineLoftJet/ISurfaceJet1";
import { prepareSampler1 } from "../surface-frame/engineLoftJet/prepareSampler1";
import { sampler as loftJetSampler } from "../surface-frame/engineLoftJet/sampler";
import { sampler1 as loftJetSampler1 } from "../surface-frame/engineLoftJet/sampler1";
import type { ISolidSurfaceJet1 } from "./ISolidSurfaceJet1";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const locateLayerBracket = AutoMovieGeometryLoftChainSamplingOperations.locateLayerBracket;
const readLoftChainCoefficients = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainCoefficients;
const readLoftChainLift = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainLift;
const frameNormal = AutoMovieGeometrySurfaceFrameOperations.normal;
const framePlace = AutoMovieGeometrySurfaceFrameOperations.place;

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
  if (!AutoMovieGeometryLoftJet.carries(chain))
    return refuseGeometry("surface", "The chain does not carry an analytic surface jet.");

  // The outward sign at one regular point; a smooth closed tube keeps it
  // everywhere, since its normal never passes through zero.
  const first: number = chain.layers[0]!.y;
  const last: number = chain.layers[chain.layers.length - 1]!.y;
  const domain = AutoMovieGeometryLoftCapSource.bounds(chain);
  const middle: number = (first + last) / 2;
  const middlePrepared: ReturnType<typeof prepareSampler1> = prepareSampler1(
    chain,
    middle,
  );
  if (!middlePrepared.success) return middlePrepared;
  const middleJet: IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> =
    middlePrepared.value.read(0);
  if (!middleJet.success) return middleJet;
  const j: ISurfaceJet1 = middleJet.value;
  const area: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    j.s,
    j.t,
  );
  // A usable unit normal projects onto at least one coordinate axis.
  // Test its largest projection directly, even for a subnormal area.
  // Keep the original area vector for the signed radial product below.
  const projected: number = Math.max(
    Math.abs(area[0]),
    Math.abs(area[1]),
    Math.abs(area[2]),
  );
  const size: number = hypotBinary64(area[0], area[1], area[2]);
  const normal: AutoMovieVector3Tuple | null = projected / size > 0 ? area : null;
  if (normal === null)
    return refuseGeometry("surface", "The chain has no regular tangent plane at its middle station.");
  let sign: 1 | -1;
  if (chain.orientation !== undefined) {
    if (chain.orientation !== 1 && chain.orientation !== -1)
      return refuseGeometry("surface", "The chain has no supported outward orientation.");
    sign = chain.orientation;
  } else {
    const f: IAutoMovieLoftSectionFrame = middlePrepared.value.frame!;
    const [cx, cz]: [number, number] = center(
      chain,
      readLoftChainCoefficients(chain, middle),
    );
    let centre: AutoMovieVector3Tuple = framePlace(f, cx, cz);
    const lift: number[] | null = readLoftChainLift(chain, middle);
    if (lift !== null) {
      const h: number =
        lift.reduce((sum: number, v: number): number => sum + v, 0) /
        lift.length;
      const n: AutoMovieVector3Tuple = frameNormal(f);
      centre = [
        centre[0] + h * n[0],
        centre[1] + h * n[1],
        centre[2] + h * n[2],
      ];
    }
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      j.p,
      centre,
    );
    const facing: number = AutoMovieGeometrySolidVector.dot(normal, out);
    if (!Number.isFinite(facing) || Math.abs(facing) <= 0)
      return refuseGeometry("surface", "The middle station's radial direction cannot identify the outward normal.");
    sign = facing > 0 !== (chain.mirrored === true) ? 1 : -1;
  }

  // Each layer has an incoming and an outgoing side. A free section belongs
  // to the nearer end of its span, with midpoint ties going to the lower end.
  // The two exterior sides serve the retained caps.
  function spanEnd(station: number): number {
    if (station < first) return 0;
    if (station > last) return 2 * chain.layers.length - 1;
    const [lo, hi] = locateLayerBracket(chain.layers, station);
    return station - chain.layers[lo]!.y <= chain.layers[hi]!.y - station
      ? 2 * lo + 1
      : 2 * hi;
  }
  const bind = prepareStationReaders(
    [...chain.layers.map((layer: IAutoMovieLoftChain.ILayer): number => layer.y), middle, ...domain],
    spanEnd,
  );
  const pointAt = bind(
    (station: number) => AutoMovieGeometryLoftPoint.sampler(chain, station),
    (entry) => entry.success,
  );
  const jetAt = bind(
    (station: number) => loftJetSampler(chain, station),
    (entry) => entry.success,
  );
  const jet1At = bind<ReturnType<typeof loftJetSampler1>>(
    (station: number) => loftJetSampler1(chain, station),
    (entry) => entry.success,
    [middle, { ...middlePrepared, value: middlePrepared.value.read }],
  );

  const value: IAutoMovieSolidSurface = {
    name: chain.name,
    period: 2 * Math.PI,
    domain,
    orientation: sign,
    point: (u, v) => {
      if (!Number.isFinite(u) || u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested point is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      const cachedPointSampler: IAutoMovieResult<
        IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
        IAutoMovieGeometryError,
        null
      > = pointAt(u);
      if (!cachedPointSampler.success) return cachedPointSampler;
      const next: IAutoMovieResult<
        AutoMovieVector3Tuple,
        IAutoMovieGeometryError,
        null
      > = cachedPointSampler.value(v);
      return cachedPointSampler.warnings === undefined
        ? next
        : {
            ...next,
            warnings: [
              ...cachedPointSampler.warnings,
              ...(next.warnings ?? []),
            ],
          };
    },
    jet: (u, v) => {
      if (!Number.isFinite(u) || u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested jet is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      const cachedJetSampler: ReturnType<typeof loftJetSampler> = jetAt(u);
      if (!cachedJetSampler.success) return cachedJetSampler;
      const result = cachedJetSampler.value(v);
      if (!result.success) return result;
      const q = result.value;
      return {
        success: true,
        value: { p: q.p, u: q.s, v: q.t, uu: q.ss, uv: q.st, vv: q.tt },
      };
    },
    jet1: (
      u: number,
      v: number,
    ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
      if (!Number.isFinite(u) || u < domain[0] || u > domain[1])
        return refuseGeometry(
          "surface",
          "The requested jet is outside the loft's owned original domain.",
          { path: "$input.u", value: u },
        );
      const cachedJet1Sampler: ReturnType<typeof loftJetSampler1> =
        jet1At(u);
      if (!cachedJet1Sampler.success) return cachedJet1Sampler;
      const result = cachedJet1Sampler.value(v);
      if (!result.success) return result;
      const q = result.value;
      return {
        success: true,
        value: { p: q.p, u: q.s, v: q.t },
      };
    },
  };
  return { success: true, value };
}
