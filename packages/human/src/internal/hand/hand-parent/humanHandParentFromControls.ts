import { AutoMovieGeometryViewAxis } from "@automovie/geometry";
import type {
  IAutoMovieHumanArmWalk,
  IAutoMovieHumanHandParent,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Read the common original scalar/frame definition directly, before an arm
 * part, tree view or raw result exists. The minimal identity/frame record
 * contains no completed neighbouring part or independently fitted section.
 */
export function humanHandParentFromControls(
  prepared: IAutoMovieHumanArmWalk.IPrepared,
): IAutoMovieHumanHandParent.IOutput {
  const controls: IAutoMovieHumanArmWalk.IPrepared["controls"] =
    prepared.controls;
  if (controls === null)
    throw new Error(
      "A hand attachment needs admitted original controls: " +
        JSON.stringify(prepared.diagnostics),
    );
  if (controls.hand === null)
    throw new Error(
      "A production hand contact has no declared wrist/hand chart",
    );
  const axis: IAutoMovieViewPart["axis"] = controls.axis;
  return {
    part: { name: controls.input.name, axis, pole: controls.scalars.pole },
    domain: controls.hand.domain,
    source: controls.field(),
    coordinates: {
      length: "calibration-mm",
      phase: "radians",
      direction: "unitless",
      phaseDirection: "+u toward +v",
    },
    relief: "absent from original view definition",
    stations: controls.hand.stations.map(
      (
        station: number,
      ): IAutoMovieHumanHandParent.IOutput["stations"][number] => {
        const frame: IAutoMovieHumanHandParent.Frame = axis.at(station);
        return { station, frame, normal: AutoMovieGeometryViewAxis.normal(frame) };
      },
    ),
  };
}
