import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { findHumanArchTurns } from "./findHumanArchTurns";
import { humanCrownReach } from "./humanCrownReach";

/**
 * Derive the cavity behind the vestibule from the placed teeth and tongue.
 *
 * Its sections stand at the last front tooth, the one behind it, the first and the
 * last molar and the root of the tongue. The sides lie one mucosa outside the crowns, and the floor one
 * mucosa under the tongue. The palate rises from the necks of the incisors to
 * its vault over the first molars, at least
 * one mucosa over the resting dorsum. ESTIMATE: the rise is a smooth step, and
 * behind the second molar the velum falls on a straight line to one mucosa over
 * the root of the tongue, between the lingual faces of the second molars.
 *
 * @param upper Teeth of the upper jaw as one row, from the midline back.
 * @param index Height of the vault over the occlusal plane against the distance between the first molars.
 */
export function humanOralCavity(
  upper: readonly IAutoMovieHumanToothPlacement[],
  tongue: IAutoMovieHumanTongueRest,
  index: number,
): Pick<IAutoMovieHumanOralAnatomy, "cavity" | "pharynx" | "palate"> {
  const mucosa: number = HUMAN_MOUTH_PRIOR_MUCOSA;
  const { corner, molar: back } = findHumanArchTurns(upper);
  const [incisor, molar, last] = [upper[0]!, upper[back]!, upper.at(-1)!];
  const occlusal: number = molar.neck[1] +
    molar.axis[1] * humanCrownReach(molar.crown);
  const palate: AutoMovieVector2Tuple = [
    molar.neck[0],
    Math.max(occlusal + index * 2 * molar.neck[2], tongue.dorsum + mucosa),
  ];
  const ridge: AutoMovieVector2Tuple = [
    incisor.neck[0] - incisor.crown.depth / 2,
    incisor.neck[1],
  ];
  const section = (
    x: number,
    width: number,
    roof: number,
  ): IAutoMovieHumanOralCavitySection => {
    const floor: number = tongue.floor - mucosa;
    const half: number = (roof - floor) / 2;
    return { x, y: floor + half, width, up: half, down: half, sweep: 0 };
  };
  const stations: IAutoMovieHumanToothPlacement[] = [
    upper[corner]!,
    ...(corner + 1 < back ? [upper[corner + 1]!] : []),
    molar,
    ...(molar === last ? [] : [last]),
  ];
  const cavity: IAutoMovieHumanOralCavitySection[] = stations.map(
    ({ neck, out, crown }): IAutoMovieHumanOralCavitySection => {
      const t: number = Math.max(
        0,
        Math.min(1, (ridge[0] - neck[0]) / (ridge[0] - palate[0])),
      );
      return section(
        neck[0],
        neck[2] + (out[2] * crown.depth) / 2 + mucosa,
        ridge[1] + (palate[1] - ridge[1]) * AutoMovieGeometryUnitStepOperations.smootherstepClamped(t),
      );
    },
  );
  cavity.push(
    section(
      tongue.back,
      last.neck[2] - (last.out[2] * last.crown.depth) / 2,
      tongue.dorsum + mucosa,
    ),
  );
  return { cavity, palate, pharynx: [tongue.back - mucosa, cavity.at(-1)!.y] };
}
