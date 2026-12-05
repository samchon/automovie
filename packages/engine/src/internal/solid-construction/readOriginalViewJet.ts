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

import { AutoMovieEngineConstruction } from "../../geometry/AutoMovieEngineConstruction";
import { AutoMovieEngineLoftSectionNative } from "../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../geometry/AutoMovieEngineLoftViewRead";
import type { IOriginalViewSection } from "./IOriginalViewSection";

/**
 * Read an original positive section's world jet without first lofting it.
 *
 * Source and axis must belong to the same immutable original part, and the
 * axis's jet must differentiate its map in this station coordinate. No chain,
 * fitted frame, lift, relief or Cartesian extension is read. A finite jet does
 * not prove regularity, outward orientation or domain ownership. A source
 * failure or absent axis jet returns a named reason; exceptions from the axis
 * callback keep their identity. With `last`, the section prepared at an equal
 * station is reused and a new one replaces it.
 */
export function readOriginalViewJet(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
  station: number,
  phase: number,
  last?: IOriginalViewSection,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
  const readAxis: IAutoMovieAxis["jet"] = axis.jet;
  if (readAxis === undefined)
    return {
      success: false,
      reason:
        "Original view world2 requires actual axis2, not frame values alone.",
    };
  const previous: IOriginalViewSection["read"] =
    last !== undefined && Object.is(last.station, station)
      ? last.read
      : undefined;
  const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets | ((phase: number) => IAutoMovieLoftSectionJet)> =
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
    let sample: (phase: number) => IAutoMovieLoftSectionJet;
    if (typeof inputs.value === "function") sample = inputs.value;
    else {
      sample = AutoMovieEngineLoftSectionNative.jet(inputs.value);
      if (last !== undefined) {
        last.station = station;
        last.read = sample;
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

/** Copy the frame rows so later callback getters cannot change them. */
function frameRows(jet: IAutoMovieViewAxisJet.IJet): number[][] {
  return [jet.value, jet.first, jet.second].map(
    (frame: IAutoMovieLoftSectionFrame): number[] => [
      ...frame.origin,
      ...frame.u,
      ...frame.v,
    ],
  );
}
