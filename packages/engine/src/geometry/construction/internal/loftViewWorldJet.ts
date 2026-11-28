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

import { AutoMovieEngineLoftSectionNative } from "../../AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../AutoMovieEngineLoftViewRead";
import { loftWorldJet } from "./loftWorldJet";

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
export function loftViewWorldJet(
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
  const rows: number[][] = frameRows(frame);

  // Both callees below read only the freshly owned numeric arrays above.
  try {
    const local: IAutoMovieLoftSectionJet =
      AutoMovieEngineLoftSectionNative.jet(inputs.value)(phase);
    const world: IAutoMovieLoftWorldJetWorld = loftWorldJet(local, rows);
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
