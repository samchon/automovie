import type {
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfilePhase,
  IAutoMovieConstructionProfilePiece,
  IAutoMovieConstructionProfileSource,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { CreateConstructionProfilePhaseChart } from "./CreateConstructionProfilePhaseChart";

export function createConstructionProfilePhase(
  source: IAutoMovieConstructionProfileSource,
  definition: IAutoMovieConstructionProfile,
): (
  piece: string,
  station: number,
  coordinate: number,
) => IAutoMovieConstructionProfilePhase.IReading {
  const charts: Map<string, CreateConstructionProfilePhaseChart> = new Map();
  for (const loop of definition.loops)
    for (const piece of loop.pieces)
      charts.set(piece.id, {
        domain: [1000 * loop.domain[0], 1000 * loop.domain[1]],
        piece,
        curve: source.curves.get(piece.source)!,
      });
  return (
    piece: string,
    station: number,
    coordinate: number,
  ): IAutoMovieConstructionProfilePhase.IReading => {
    const chart: CreateConstructionProfilePhaseChart | undefined = charts.get(
      piece,
    );
    if (
      chart === undefined ||
      station < chart.domain[0] ||
      station > chart.domain[1] ||
      coordinate < 0 ||
      coordinate > 1
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original phase query is outside its actual piece chart.",
      );
    const original: IAutoMovieConstructionProfilePiece = chart!.piece;
    const factor: number =
      original.direction * (original.clock[1] - original.clock[0]);
    const clock: number =
      original.clock[original.direction === 1 ? 0 : 1] + factor * coordinate;
    const local: IAutoMovieConstructionProfileSource.IPhase | null =
      chart!.curve.phase === undefined
        ? chart!.curve.jet(station, clock)
        : chart!.curve.phase(station, clock);
    if (local === null)
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original profile phase derivatives are unavailable.",
      );
    const frame: IAutoMovieLoftSectionFrame = source.plane.axis.at(station);

    /**
     * Carry a scaled section-plane vector into the world.
     *
     * At a fixed station only the local curve differentiates in phase, so
     * derivatives map through the frame alone.
     */
    function world(
      value: readonly [number, number],
      scale: number,
    ): [number, number, number] {
      return [0, 1, 2].map(
        (k: number): number =>
          scale * (frame.u[k]! * value[0] + frame.v[k]! * value[1]),
      ) as [number, number, number];
    }
    const p: [number, number, number] = world(local!.p, 1);
    for (let k: number = 0; k < 3; k++) p[k]! += frame.origin[k]!;
    const result: IAutoMovieConstructionProfilePhase.IReading = {
      p,
      t: world(local!.t, factor),
      tt: local!.tt === null ? null : world(local!.tt, factor * factor),
    };

    // Detects overflow of this code's own world placement, not an invalid
    // input.
    if (
      result.p.some(AutoMovieEngineMath.overflowsBinary64) ||
      result.t.some(AutoMovieEngineMath.overflowsBinary64) ||
      (result.tt !== null &&
        result.tt.some(AutoMovieEngineMath.overflowsBinary64))
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original phase query has an unrepresentable world result.",
      );
    return result;
  };
}
