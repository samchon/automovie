import type {
  IAutoMovieAxis,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieLoftWorldJetWorld,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "../../AutoMovieEngineConstruction";
import { AutoMovieEngineLoftSectionNative } from "../../AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../AutoMovieEngineLoftViewRead";

/*
 * Read an original positive section's world total2 before lofting.
 */
export namespace originalViewJet {
  export function at(
    source: IAutoMovieLoftViewSource.ISource,
    axis: IAutoMovieAxis,
    station: number,
    phase: number,
  ): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
    return read(source, axis, station, phase);
  }

  /*
   * Bind the immutable source and retain its last prepared numeric section.
   * The axis remains a separate callback for each world jet.
   */
  export function prepare(
    source: IAutoMovieLoftViewSource.ISource,
    axis: IAutoMovieAxis,
  ): (
    station: number,
    phase: number,
  ) => IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
    const cache: ISectionCache = {};
    return (
      station: number,
      phase: number,
    ): IAutoMovieResult<IAutoMovieSolidSurface.IJet> =>
      read(source, axis, station, phase, cache);
  }
}

/*
 * Read an original positive section's world total2 without first lofting it.
 *
 * Source and axis must belong to the same immutable original part. The axis's
 * physical jet must differentiate its at map in this same station coordinate.
 * This reads no chain, fitted frame, lift, relief or Cartesian Taylor
 * extension. A finite jet is not a regularity, outward-orientation or
 * owned-domain proof. Closed-pole/source failures and absent axis2 return a
 * named string. Exceptions from the actual axis callback or its returned
 * getters keep their identity.
 */
function read(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
  station: number,
  phase: number,
  cache?: ISectionCache,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
  const readAxis: IAutoMovieAxis["jet"] = axis.jet;
  if (readAxis === undefined)
    return {
      success: false,
      reason:
        "Original view world2 requires actual axis2, not frame values alone.",
    };
  const previous: SectionReader | undefined =
    cache !== undefined && Object.is(cache.station, station)
      ? cache.read
      : undefined;
  const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets | SectionReader> =
    previous === undefined
      ? AutoMovieEngineLoftViewRead.jets(source, station)
      : { success: true, value: previous };
  if (!inputs.success)
    return { success: false, reason: `Original view world2: ${inputs.reason}` };

  const frame: IAutoMovieViewAxisJet.IJet | null = readAxis.call(axis, station);
  if (frame === null)
    return {
      success: false,
      reason: `Original view world2 has no axis2 at station ${station} mm.`,
    };
  const rows: number[][] = frameRows(frame);

  // Preparation owns the station's scalars, while frame rows come from this read.
  try {
    let sample: SectionReader;
    if (typeof inputs.value === "function") sample = inputs.value;
    else {
      sample = AutoMovieEngineLoftSectionNative.jet(inputs.value);
      if (cache !== undefined) {
        cache.station = station;
        cache.read = sample;
      }
    }
    const local: IAutoMovieLoftSectionJet = sample(phase);
    const world: IAutoMovieLoftWorldJetWorld = AutoMovieEngineConstruction.loftWorldJet(
      local,
      rows,
    );
    return {
      success: true,
      value: {
        p: world.p,
        u: world.s,
        v: world.t,
        uu: world.ss,
        uv: world.st,
        vv: world.tt,
      },
    };
  } catch (error: unknown) {
    return {
      success: false,
      reason: `Original view world2: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/*
 * A private numeric section prepared at one physical station.
 */
type SectionReader = (phase: number) => IAutoMovieLoftSectionJet;

interface ISectionCache {
  station?: number;
  read?: SectionReader;
}

/*
 * Copy value/first/second origin/u/v data into owned rows, so later callback
 * getters cannot change what the world jet reads.
 */
function frameRows(jet: IAutoMovieViewAxisJet.IJet): number[][] {
  return [jet.value, jet.first, jet.second].map(
    (frame: IAutoMovieLoftSectionFrame): number[] => [
      ...frame.origin,
      ...frame.u,
      ...frame.v,
    ],
  );
}
