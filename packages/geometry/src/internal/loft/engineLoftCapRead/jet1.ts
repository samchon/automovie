import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftCapSource } from "../../../geometry/loft/IAutoMovieLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import * as AutoMovieGeometryLoftCapSourceOperations from "../../../operations/AutoMovieGeometryLoftCapSourceOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { ISectionJet1 } from "../engineLoftSectionNative/ISectionJet1";
import { jet1 as nativeJet1 } from "../engineLoftSectionNative/jet1";
import { finite } from "./finite";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const at = AutoMovieGeometryLoftCapSourceOperations.at;
const jets = AutoMovieGeometryLoftViewReadOperations.jets;

/**
 * Read the first-order (`D1`) jet of a cap at a station past the layers.
 *
 * A station outside retained cap ownership succeeds with null. Preserves the
 * exact `frame.second` finiteness check and warning/refusal contract of
 * `engineLoftCapRead/jet.ts` while routing local section evaluation through
 * `nativeJet1`.
 */
export function jet1(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieResult<
  {
    readonly native1: IAutoMovieLoftSectionNative.Reader<ISectionJet1>;
    readonly f: number[][];
  } | null,
  IAutoMovieGeometryError,
  null
> {
  const owner: IAutoMovieLoftCapSource.ISource | null = at(chain, station);
  if (owner === null) return { success: true, value: null };
  if (station === owner.station)
    return refuseGeometry(
      "surface",
      "The collapsed original pole has no regular physical2 chart.",
      { path: "$input.station", value: station },
    );
  const inputs: IAutoMovieResult<
    IAutoMovieLoftViewRead.IJets,
    IAutoMovieGeometryError,
    null
  > = jets(chain.nativeSource!.data, station);
  if (!inputs.success) return inputs;
  if (owner.axis.jet === undefined)
    return refuseGeometry(
      "surface",
      "The original cap axis has no physical2 owner.",
      { path: "$input.axis.jet", value: station },
    );
  const frame: ReturnType<NonNullable<typeof owner.axis.jet>> =
    owner.axis.jet(station);
  if (
    frame === null ||
    ![frame.value, frame.first, frame.second].every(finite)
  )
    return refuseGeometry(
      "surface",
      "The original cap axis has no physical2 at this station.",
      { path: "$input.axis.jet", value: station },
    );
  const local: ReturnType<typeof nativeJet1> = nativeJet1(inputs.value);
  if (!local.success) return local;
  return {
    ...local,
    value: {
      native1: local.value,
      f: [frame.value, frame.first].map(
        (value: IAutoMovieLoftSectionFrame): number[] => [
          ...value.origin,
          ...value.u,
          ...value.v,
        ],
      ),
    },
  };
}
