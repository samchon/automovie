import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryLoftFrame } from "../../../geometry/loft/AutoMovieGeometryLoftFrame";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieLoftViewFullSource } from "../../../geometry/loft/IAutoMovieLoftViewFullSource";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryLoftReliefComposeOperations from "../../../operations/AutoMovieGeometryLoftReliefComposeOperations";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import * as AutoMovieGeometryLoftViewSourceOperations from "../../../operations/AutoMovieGeometryLoftViewSourceOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { prepareOriginalViewJet } from "../../solid-construction/prepareOriginalViewJet";
import { prepareReliefJetStation } from "../engineLoftReliefCompose/prepareReliefJetStation";
import { withSectionReading } from "../withSectionReading";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const prepareReliefPointStation = AutoMovieGeometryLoftReliefComposeOperations.prepareReliefPointStation;
const point = AutoMovieGeometryLoftSectionNativeOperations.point;
const readValues = AutoMovieGeometryLoftViewReadOperations.values;
const createViewSource = AutoMovieGeometryLoftViewSourceOperations.create;

export function create(
  input: IAutoMovieLoftViewFullSource.IInput,
): IAutoMovieResult<IAutoMovieLoftViewFullSource.IReader, IAutoMovieGeometryError, null> {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    createViewSource(input);
  if (prepared === null)
    return refuseGeometry("surface", "Full native reader needs an admitted direct scalar source.", { path: "$input.fullness", value: input.fullness.kind });
  if (!prepared.success) return prepared;
  const source: IAutoMovieLoftViewSource.ISource = prepared.value;
  const domain: readonly [number, number] = [
    source.domain[0],
    source.domain[1],
  ];
  const axis: IAutoMovieLoftViewFullSource.IInput["axis"] = input.axis;
  const reliefs: NonNullable<IAutoMovieLoftViewFullSource.IInput["reliefs"]> =
    [...(input.reliefs ?? [])];
  const worldJet: ReturnType<typeof prepareOriginalViewJet> =
    prepareOriginalViewJet(source, axis);

  const pointStations: number[] = [];
  const pointReaders: IAutoMovieResult<
    IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
    IAutoMovieGeometryError,
    null
  >[] = [];
  const reliefJetStations: number[] = [];
  const reliefJetAppliers: ReturnType<typeof prepareReliefJetStation>[] = [];

  function lookupCache<T>(
    stations: number[],
    entries: T[],
    s: number,
    build: (station: number) => T,
    shouldCache: (entry: T) => boolean = (): boolean => true,
  ): T {
    const count: number = stations.length;
    if (count > 0 && Object.is(s, stations[count - 1]))
      return entries[count - 1]!;
    for (let i: number = count - 2; i >= 0; --i) {
      if (Object.is(s, stations[i])) {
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
    const created: T = build(s);
    if (!shouldCache(created)) return created;
    if (count < STATION_CACHE_LIMIT) {
      stations.push(s);
      entries.push(created);
    } else {
      for (let j: number = 0; j < STATION_CACHE_LIMIT - 1; ++j) {
        stations[j] = stations[j + 1]!;
        entries[j] = entries[j + 1]!;
      }
      stations[STATION_CACHE_LIMIT - 1] = s;
      entries[STATION_CACHE_LIMIT - 1] = created;
    }
    return created;
  }

  /**
   * Each capability admits the actual owned physical domain before reading.
   */
  function admit(s: number): IAutoMovieResult<null, IAutoMovieGeometryError> {
    return s < domain[0] || s > domain[1]
      ? refuseGeometry(
          "surface",
          "Full native query is outside its actual source domain.",
          { path: "$input.station", value: s },
        )
      : { success: true, value: null };
  }

  /**
   * Value preparation requests no physical-station derivatives.
   */
  function pointAt(
    s: number,
  ): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>, IAutoMovieGeometryError, null> {
    const admitted: ReturnType<typeof admit> = admit(s);
    if (!admitted.success) return admitted;
    const reading: IAutoMovieResult<IAutoMovieLoftViewRead.IValues, IAutoMovieGeometryError, null> =
      readValues(source, s);
    if (!reading.success) return reading;
    const rawFrame: IAutoMovieLoftSectionFrame = axis.at(s);
    const frame: IAutoMovieLoftSectionFrame = {
      origin: [rawFrame.origin[0], rawFrame.origin[1], rawFrame.origin[2]],
      u: [rawFrame.u[0], rawFrame.u[1], rawFrame.u[2]],
      v: [rawFrame.v[0], rawFrame.v[1], rawFrame.v[2]],
    };
    const values: IAutoMovieLoftViewRead.IValues = reading.value;
    const pole: boolean = source.caps.some(
      (cap: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
        cap.pole === s,
    );
    if (
      pole &&
      !values.extents.every((extent: number): boolean => extent === 0)
    )
      return refuseGeometry(
        "surface",
        "The original cap tip differs from its actual collapsed source.",
        { path: "$input.station", value: s },
      );
    const read: ReturnType<typeof point> | null = pole ? null : point(values);
    if (read?.success === false) return read;
    const applyRelief: ReturnType<typeof prepareReliefPointStation> =
      prepareReliefPointStation(reliefs, s, read === null);
    return {
      ...reading,
      value(
        t: number,
      ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
        const local: ReturnType<IAutoMovieLoftSectionNative.Reader<[number, number]>> | null =
          read === null ? null : read.value(t);
        if (local?.success === false) return local;
        const p: AutoMovieVector3Tuple =
          local === null
            ? [...frame.origin]
            : AutoMovieGeometryLoftFrame.place(frame, local.value[0], local.value[1]);
        if (applyRelief === null) return { success: true, value: p };
        const relieved: ReturnType<NonNullable<typeof applyRelief>> =
          applyRelief(p, t);
        return relieved.success ? { ...relieved, value: p } : relieved;
      },
    };
  }

  return { ...prepared, value: {
    domain,
    pointAt,
    point: (
      s: number,
      t: number,
    ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> =>
      withSectionReading(
        lookupCache(
          pointStations,
          pointReaders,
          s,
          pointAt,
          (
            entry: IAutoMovieResult<
              IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>,
              IAutoMovieGeometryError,
              null
            >,
          ): boolean => entry.success,
        ),
        (read: IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>) => read(t),
      ),
    jet: (
      s: number,
      t: number,
    ): IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> => {
      const admitted: ReturnType<typeof admit> = admit(s);
      if (!admitted.success) return admitted;
      if (
        source.caps.some(
          (cap: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
            cap.pole === s,
        )
      )
        return refuseGeometry(
          "surface",
          "The collapsed original pole has no regular physical2 chart.",
          { path: "$input.station", value: s },
        );
      const original: IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> =
        worldJet(s, t);
      if (!original.success) return original;
      const bare: IAutoMovieSolidSurface.IJet = original.value;
      if (reliefs.length === 0) return original;
      const applyRelief: ReturnType<typeof prepareReliefJetStation> =
        lookupCache(
          reliefJetStations,
          reliefJetAppliers,
          s,
          (station: number): ReturnType<typeof prepareReliefJetStation> =>
            prepareReliefJetStation(reliefs, station),
        );
      if (applyRelief === null) return original;
      const full: IAutoMovieLoftSurfaceJet = {
        p: bare.p,
        s: bare.u,
        t: bare.v,
        ss: bare.uu,
        st: bare.uv,
        tt: bare.vv,
      };
      const relieved: ReturnType<NonNullable<typeof applyRelief>> =
        applyRelief(full, t);
      if (!relieved.success) return relieved;
      return { ...original, value: {
        p: full.p,
        u: full.s,
        v: full.t,
        uu: full.ss,
        uv: full.st,
        vv: full.tt,
      } };
    },
  } };
}

const STATION_CACHE_LIMIT: number = 8;
