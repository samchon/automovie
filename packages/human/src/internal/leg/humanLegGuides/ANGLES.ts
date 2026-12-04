import type { IAutoMovieHumanLegSectionRows } from "@automovie/interface";
import { AutoMovieHumanLegSectionRows } from "../../../generation/AutoMovieHumanLegSectionRows";

export const ANGLES: readonly number[] =
  AutoMovieHumanLegSectionRows.GUIDES.map(
    (g: IAutoMovieHumanLegSectionRows.IGuide): number => g.angle,
  );
