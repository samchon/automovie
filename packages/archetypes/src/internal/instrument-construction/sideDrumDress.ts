import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";
import { drumDress } from "../drum-kit/drumDress";
import { SIDE_DRUM_BUILD } from "./SIDE_DRUM_BUILD";

/** The visible parts of a side drum: hoops, skins, tension rods with their lugs, coiled snares. */
export function sideDrumDress(
  build: AutoMovieArchetypeSideDrum.IParams["build"],
): readonly IDetailForm.Row[] {
  const { shell, skin, hoop } = { ...SIDE_DRUM_BUILD, ...build };
  return [
    ...drumDress("shell", { shell, skin, hoop }, false),
    // A square head over its washer at either end of the threaded rod.
    [/^rod\d+$/, turnedForm([
      [0.6, 0], [0.7, 0, 0.1], [0.7, 0, 1.2], [1, 0, 1.25], [1, 0, 1.9], [0.62, 0, 2], [0.62, 1, -2],
      [1, 1, -1.9], [1, 1, -1.25], [0.7, 1, -1.2], [0.7, 1, -0.1], [0.6, 1],
    ])],
    // A tube lug: full in its middle, drawn in toward both rods.
    [/^lug\d+$/, carvedForm("y", [
      [0, 0.5, 0.7, 3], [0.05, 0.62, 0.8, 3], [0.2, 0.7, 0.84, 3], [0.36, 1, 1, 4], [0.64, 1, 1, 4],
      [0.8, 0.7, 0.84, 3], [0.95, 0.62, 0.8, 3], [1, 0.5, 0.7, 3],
    ])],
    [/^snare\d+$/, windings(40)],
  ];
}
