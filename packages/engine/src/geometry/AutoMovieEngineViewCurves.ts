import type {
  IAutoMovieLoftContract,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
  IAutoMovieViewCurves,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieEngineViewOutline } from "./AutoMovieEngineViewOutline";
import { AutoMovieEngineViewOutlineRead } from "./AutoMovieEngineViewOutlineRead";

/**
 * The four original view edges, evaluated independently of section/fullness
 * admission and of final coefficient interpolation.
 *
 * A world point uses the supplied axis's actual `at(station)` frame, not the
 * natural spline of frames stored on emitted layers. Scalar station jets
 * therefore describe the source outline only; this API does not claim world
 * derivatives without an axis jet contract. A zero outline at a pole reads the
 * axis origin even when the loft emits no section there. Malformed outlines
 * remain named diagnostics while the other source curves survive.
 */
export namespace AutoMovieEngineViewCurves {
  /**
   * Prepare all original edges without reading the fullness owner or emitting a
   * section.
   */
  export function create(
    part: IAutoMovieViewPart,
  ): IAutoMovieViewCurves.IResult {
    const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    const ends: IAutoMovieViewOutline.IEnds = {};
    const first: number | undefined = part.stations[0];
    const last: number | undefined = part.stations[part.stations.length - 1];
    const bottom: boolean = part.pole === "bottom" || part.pole === "both";
    const top: boolean = part.pole === "top" || part.pole === "both";
    // A declared pole stands at a principal station; without one no edge has
    // its pole, and each edge is reported as unprepared.
    const unplaced: boolean = (bottom || top) && first === undefined;
    if (unplaced)
      diagnostics.push({
        producer: `view.${part.name}`,
        level: 2,
        contract: "stations",
        detail: `pole ${part.pole} has no principal station to stand at`,
      });
    if (bottom && first !== undefined) ends.bottom = first;
    if (top && last !== undefined) ends.top = last;
    const curves: IAutoMovieViewCurves.ICurve[] = [];
    for (const view of ["front", "side"] as const)
      for (const sign of ["positive", "negative"] as const) {
        const name: IAutoMovieViewCurves.ICurve["name"] = `${view}.${sign}`;
        const direction: IAutoMovieViewCurves.ICurve["direction"] =
          view === "front" ? "u" : "v";
        if (unplaced) {
          curves.push({ name, direction, outline: null });
          continue;
        }
        const prepared: IAutoMovieViewOutline.IResult =
          AutoMovieEngineViewOutline.create(part[view][sign], ends);
        if (!prepared.success)
          diagnostics.push({
            producer: `view.${part.name}`,
            level: 2,
            contract: prepared.contract,
            detail: `${name}: ${prepared.detail}`,
          });
        curves.push({
          name,
          direction,
          outline: !prepared.success ? null : prepared.value,
        });
      }
    return { curves, diagnostics };
  }

  /**
   * Locate one source edge; invalid input stays an explicit failure and is
   * never connected across by this owner.
   */
  export function at(
    curve: IAutoMovieViewCurves.ICurve,
    axis: IAutoMovieViewPart["axis"],
    station: number,
  ): IAutoMovieResult<IAutoMovieViewCurves.IReading> {
    if (curve.outline === null)
      return {
        success: false,
        reason: `${curve.name} has no admitted source outline`,
      };
    const result: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
      AutoMovieEngineViewOutlineRead.at(curve.outline, station);
    if (!result.success)
      return { success: false, reason: `${curve.name}: ${result.reason}` };
    const scalar: IAutoMovieViewOutline.IReading = result.value;
    let frame: IAutoMovieLoftSectionFrame;
    try {
      frame = axis.at(station);
    } catch (error: unknown) {
      return {
        success: false,
        reason: `${curve.name} at ${station}: the actual source axis failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
      };
    }
    const direction: readonly number[] = frame[curve.direction];
    const point: [number, number, number] = [0, 1, 2].map(
      (c: number): number => frame.origin[c]! + scalar.value * direction[c]!,
    ) as [number, number, number];
    return { success: true, value: { scalar, frame, point } };
  }
}
