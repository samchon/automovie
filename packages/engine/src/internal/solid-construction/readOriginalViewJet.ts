import type {
  IAutoMovieAxis,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieLoftWorldJetWorld,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieEngineLoftSectionNative } from "../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../geometry/AutoMovieEngineLoftViewRead";
import { readOriginalViewJetFrameRows } from "./readOriginalViewJetFrameRows";
import { loftWorldJet } from "../view-loft-inputs/loftWorldJet";

/**
 * Read an original positive section's world jet without first lofting it.
 *
 * Source and axis must belong to the same immutable original part, and the
 * axis's jet must differentiate its map in this station coordinate. No chain,
 * fitted frame, lift, relief or Cartesian extension is read. A finite jet does
 * not prove regularity, outward orientation or domain ownership. A source
 * failure or absent axis jet returns a named reason; exceptions from the axis
 * callback keep their identity.
 */
export function readOriginalViewJet(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
  station: number,
  phase: number,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
  const readAxis: IAutoMovieAxis["jet"] = axis.jet;
  if (readAxis === undefined)
    return {
      success: false,
      reason:
        "Original view world2 requires actual axis2, not frame values alone.",
    };
  const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
    AutoMovieEngineLoftViewRead.jets(source, station);
  if (!inputs.success)
    return { success: false, reason: `Original view world2: ${inputs.reason}` };

  const frame: IAutoMovieViewAxisJet.IJet | null = readAxis.call(axis, station);
  if (frame === null)
    return {
      success: false,
      reason: `Original view world2 has no axis2 at station ${station} mm.`,
    };
  const rows: number[][] = readOriginalViewJetFrameRows(frame);

  // Preparation owns the station's scalars, while frame rows come from this read.
  try {
    const sample: (phase: number) => IAutoMovieLoftSectionJet =
      AutoMovieEngineLoftSectionNative.jet(inputs.value);
    const local: IAutoMovieLoftSectionJet = sample(phase);
    const world: IAutoMovieLoftWorldJetWorld = loftWorldJet(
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
