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
import type { ISurfaceJet1 } from "../surface-frame/engineLoftJet/ISurfaceJet1";
import { prepareSampler1 } from "../surface-frame/engineLoftJet/prepareSampler1";
import { sampler as loftJetSampler } from "../surface-frame/engineLoftJet/sampler";
import { sampler1 as loftJetSampler1 } from "../surface-frame/engineLoftJet/sampler1";
import type { ISolidSurfaceJet1 } from "./ISolidSurfaceJet1";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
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
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    j.s,
    j.t,
  );
  const size: number = hypotBinary64(normal[0], normal[1], normal[2]);
  if (!(size > 0) || !Number.isFinite(size))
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

  const STATION_CACHE_LIMIT: number = 8;
  const pointStations: number[] = [];
  const pointSamplers: IAutoMovieResult<
    IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
    IAutoMovieGeometryError,
    null
  >[] = [];
  const jetStations: number[] = [];
  const jetSamplers: ReturnType<typeof loftJetSampler>[] = [];
  const jet1Stations: number[] = [middle];
  const jet1Samplers: ReturnType<typeof loftJetSampler1>[] = [
    { ...middlePrepared, value: middlePrepared.value.read },
  ];

  function lookupStation<T extends { readonly success: boolean }>(
    stations: number[],
    entries: T[],
    u: number,
    create: (station: number) => T,
  ): T {
    const count: number = stations.length;
    if (count > 0 && Object.is(u, stations[count - 1]))
      return entries[count - 1]!;
    for (let i: number = count - 2; i >= 0; --i) {
      if (Object.is(u, stations[i])) {
        const hitStation: number = stations[i]!;
        const hitEntry: T = entries[i]!;
        for (let j: number = i; j < count - 1; ++j) {
          stations[j] = stations[j + 1]!;
          entries[j] = entries[j + 1]!;
        }
        stations[count - 1] = hitStation;
        entries[count - 1] = hitEntry;
        return hitEntry;
      }
    }
    const created: T = create(u);
    if (!created.success) return created;
    if (count < STATION_CACHE_LIMIT) {
      stations.push(u);
      entries.push(created);
    } else {
      for (let j: number = 0; j < STATION_CACHE_LIMIT - 1; ++j) {
        stations[j] = stations[j + 1]!;
        entries[j] = entries[j + 1]!;
      }
      stations[STATION_CACHE_LIMIT - 1] = u;
      entries[STATION_CACHE_LIMIT - 1] = created;
    }
    return created;
  }

  const createPointSampler = (
    station: number,
  ): IAutoMovieResult<
    IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
    IAutoMovieGeometryError,
    null
  > => AutoMovieGeometryLoftPoint.sampler(chain, station);
  const createJetSampler = (
    station: number,
  ): ReturnType<typeof loftJetSampler> => loftJetSampler(chain, station);
  const createJet1Sampler = (
    station: number,
  ): ReturnType<typeof loftJetSampler1> => loftJetSampler1(chain, station);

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
      > = lookupStation(pointStations, pointSamplers, u, createPointSampler);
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
      const cachedJetSampler: ReturnType<typeof loftJetSampler> = lookupStation(
        jetStations,
        jetSamplers,
        u,
        createJetSampler,
      );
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
        lookupStation(jet1Stations, jet1Samplers, u, createJet1Sampler);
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
