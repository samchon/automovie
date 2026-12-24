import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

/** Scalp hair of one style with the length, curl and hairline that suit it, short of a colour. */
export interface IHumanHairLook extends Omit<
  IAutoMovieHumanScalpHair,
  "color" | "style"
> {
  readonly style: IAutoMovieHumanHairDesign;
}
