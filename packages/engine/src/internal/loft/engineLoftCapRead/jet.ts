import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieLoftCapRead,
  IAutoMovieLoftCapSource,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewRead,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../AutoMovieEngineLoftAdmissionError";
import { at } from "../engineLoftCapSource/at";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import { jets } from "../engineLoftViewRead/jets";
import { finite } from "./finite";

/**
 * Read the second-order jet of a cap at a station past the layers.
 *
 * Returns `null` outside every retained cap source. Throws at the collapsed
 * pole or where the native view or cap axis has no second-order reading.
 */
export function jet(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieLoftCapRead.IJetResult {
  const owner: IAutoMovieLoftCapSource.ISource | null =
    at(chain, station);
  if (owner === null) return null;
  if (station === owner.station)
    throw new AutoMovieEngineLoftAdmissionError(
      "The collapsed original pole has no regular physical2 chart.",
    );
  const inputs: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> =
    jets(chain.nativeSource!.data, station);
  if (!inputs.success)
    throw new AutoMovieEngineLoftAdmissionError(readGeometryFailureReason(inputs));
  if (inputs.value === null)
    throw new AutoMovieEngineLoftAdmissionError("The cap source has no admitted section jet.");
  if (owner.axis.jet === undefined)
    throw new AutoMovieEngineLoftAdmissionError(
      "The original cap axis has no physical2 owner.",
    );
  const frame: ReturnType<NonNullable<typeof owner.axis.jet>> =
    owner.axis.jet(station);
  if (
    frame === null ||
    ![frame.value, frame.first, frame.second].every(finite)
  )
    throw new AutoMovieEngineLoftAdmissionError(
      "The original cap axis has no physical2 at this station.",
    );
  return {
    native: nativeJet(inputs.value),
    f: [frame.value, frame.first, frame.second].map(
      (value: IAutoMovieLoftSectionFrame): number[] => [
        ...value.origin,
        ...value.u,
        ...value.v,
      ],
    ),
  };
}
