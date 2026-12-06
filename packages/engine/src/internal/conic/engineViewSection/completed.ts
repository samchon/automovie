import type { IAutoMovieViewSection } from "@automovie/interface";

import { diagonals } from "./diagonals";
import type { Measured } from "./Measured";
import { observations } from "./observations";

/** Decorate a selected public section, keeping its measured girth. */
export function completed(value: Measured): IAutoMovieViewSection.ISection {
  const section: IAutoMovieViewSection.ISection = observations(value);
  section.diagonals = diagonals(section);
  return section;
}
