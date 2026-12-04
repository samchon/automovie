import { AutoMovieEngineMotionSail, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

/**
 * Prepare running trim, rise, wetted keel length and resistance.
 *
 * Rise is measured from static draft at the same keel station. Supply that
 * depth in metres, measured at rest or obtained from hydrostatic equilibrium
 * for the hull's loading and water density. The porpoising check covers
 * deadrise up to 20° within the empirical chart.
 *
 * @see {@link https://github.com/elcf/python-openplaning/blob/8c2550ec34d1ff9d2322ff05a65406a53fc940f3/openplaning/openplaning.py | OpenPlaning, PlaningBoat.get_steady_trim}
 * @see {@link https://doi.org/10.5957/mt1.1964.1.4.71 | Savitsky (1964), Hydrodynamic Design of Planing Hulls}
 * @see {@link https://www.ittc.info/media/11780/75-02-02-01.pdf#page=6 | ITTC 7.5-02-02-01 (2021), §3.3.3, static immersion datum}
 * @returns The attitude or a size, speed or porpoising refusal.
 */
export function plane(
  props: AutoMovieEngineMotionSail.IPlane,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionSail.IPlaning>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSail.RefusalKind> {
  return AutoMovieEngineMotionSail.plane(props);
}
