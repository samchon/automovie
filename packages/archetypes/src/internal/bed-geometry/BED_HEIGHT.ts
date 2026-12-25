import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The heights a bed maker gives for ordinary beds at home.
 *
 * Another shop's guide says that most beds sold stand 22 to 26 inches high
 * (https://www.mattressstoreslosangeles.com/blogs/mattress-buying-guide/how-tall-should-a-bed-be),
 * which lies inside this range.
 */
export const BED_HEIGHT: IAutoMovieModelSource = {
  type: "web",
  title: "Dreams, bed height guide",
  address: "https://dreams.co.uk/bed-mattress-guide/bed-height-guide",
  reads: "typically 18 to 36 inches from the floor, frame and mattress together",
};
