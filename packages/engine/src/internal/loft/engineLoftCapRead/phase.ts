import type { IAutoMovieLoftCapSource, IAutoMovieLoftChain, IAutoMovieLoftPhaseReading, IAutoMovieLoftSectionFrame, IAutoMovieLoftSectionPhase, IAutoMovieLoftViewRead, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftCapSource } from "../../../geometry/AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftFrame } from "../../../geometry/AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import { AutoMovieEngineLoftSectionNative } from "../../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../../geometry/AutoMovieEngineLoftViewRead";

/**
 * Prepare the phase reader of a cap section at a station past the layers.
 *
 * Returns `null` outside every retained cap source. Throws when the cap tip
 * differs from its collapsed source.
 */
export function phase(
  chain: IAutoMovieLoftChain,
  station: number,
): ((phi: number) => IAutoMovieLoftPhaseReading) | null {
  const owner: IAutoMovieLoftCapSource.ISource | null =
    AutoMovieEngineLoftCapSource.at(chain, station);
  if (owner === null) return null;
  const result: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> =
    AutoMovieEngineLoftViewRead.values(chain.nativeSource!.data, station);
  if (!result.success)
    throw new AutoMovieEngineLoftAdmissionError(result.reason);
  const inputs: IAutoMovieLoftViewRead.IValues = result.value;
  const frame: IAutoMovieLoftSectionFrame = owner.axis.at(station);
  const collapsed: boolean =
    station === owner.station &&
    inputs.extents.every((x: number): boolean => x === 0);
  if (
    station === owner.station &&
    (!collapsed ||
      frame.origin.some(
        (x: number, k: number): boolean => x !== owner.point[k],
      ))
  )
    throw new AutoMovieEngineLoftAdmissionError(
      "The original cap tip differs from its actual collapsed source.",
    );
  const local: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
    collapsed ? null : AutoMovieEngineLoftSectionNative.phase(inputs);
  return (phi: number): IAutoMovieLoftPhaseReading => {
    let p: [number, number, number];
    let t: [number, number, number];
    if (local === null) {
      p = [...owner.point];
      t = [0, 0, 0];
    } else {
      const at: ReturnType<typeof local> = local(phi);
      p = AutoMovieEngineLoftFrame.place(frame, at.p[0], at.p[1]);
      t = [0, 1, 2].map(
        (k: number): number => at.t[0] * frame.u[k]! + at.t[1] * frame.v[k]!,
      ) as [number, number, number];
    }
    AutoMovieEngineLoftReliefCompose.phase(
      { p, t },
      chain.reliefs ?? [],
      station,
      phi,
      collapsed,
    );
    return { p, t };
  };
}
