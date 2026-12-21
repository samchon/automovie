import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { prepareHumanJointStations } from "../../kinematics/path-runs/prepareHumanJointStations";
import type { IHumanDistalSection } from "./IHumanDistalSection";

type Section<Datum extends string> = Omit<IHumanDistalSection, "stationMm"> & {
  /** Joint followed by signed distal distance in millimetres. */
  readonly at: readonly [Datum, number];
};

/** Register palm and digit contours before applying their transverse scale. */
export function placeHumanDistalSections<Datum extends string>(
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  indices: Readonly<Record<Datum, number>>,
  sections: readonly Section<Datum>[],
): IHumanDistalSection[] {
  const station = prepareHumanJointStations(path, indices);
  return sections.map(({ at, ...section }) => ({
    stationMm: station(at[0], at[1]), ...section,
  }));
}
