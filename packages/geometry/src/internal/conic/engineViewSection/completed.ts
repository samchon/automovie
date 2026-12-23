
import type { Measured } from "./Measured";
import { diagonals } from "./diagonals";
import { observations } from "./observations";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/** Decorate a selected public section, keeping its measured girth. */
export function completed(value: Measured): IAutoMovieViewSection.ISection {
  const section: IAutoMovieViewSection.ISection = observations(value);
  section.diagonals = diagonals(section);
  return section;
}
