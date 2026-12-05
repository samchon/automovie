import type { IAutoMovieLoftCapRead, IAutoMovieLoftCapSource, IAutoMovieLoftChain, IAutoMovieLoftSectionFrame, IAutoMovieLoftViewRead, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftCapSource } from "../../../geometry/AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftSectionNative } from "../../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../../geometry/AutoMovieEngineLoftViewRead";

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
    AutoMovieEngineLoftCapSource.at(chain, station);
  if (owner === null) return null;
  if (station === owner.station)
    throw new AutoMovieEngineLoftAdmissionError(
      "The collapsed original pole has no regular physical2 chart.",
    );
  const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
    AutoMovieEngineLoftViewRead.jets(chain.nativeSource!.data, station);
  if (!inputs.success)
    throw new AutoMovieEngineLoftAdmissionError(inputs.reason);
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
    native: AutoMovieEngineLoftSectionNative.jet(inputs.value),
    f: [frame.value, frame.first, frame.second].map(
      (value: IAutoMovieLoftSectionFrame): number[] => [
        ...value.origin,
        ...value.u,
        ...value.v,
      ],
    ),
  };
}

/**
 * Whether a returned frame's rows each hold three components.
 *
 * Bad returned data differ from a callback throwing its own error.
 */
function finite(frame: IAutoMovieLoftSectionFrame): boolean {
  return [frame.origin, frame.u, frame.v].every(
    (row: number[]): boolean => row.length === 3,
  );
}
