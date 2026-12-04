import { AutoMovieHumanF1FacePriors } from "../../../generation/AutoMovieHumanF1FacePriors";

export function radius(globe: number = AutoMovieHumanF1FacePriors.GLOBE_AXIAL_MM / 2, lid: number = AutoMovieHumanF1FacePriors.UPPER_LID_MM): number {
  return globe + lid;
}
