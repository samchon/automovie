import type { AutoMovieHumanSexPair } from "@automovie/interface";

/** Body mass index mean and SD by sex, kg/m2; ANSUR 1988 working data, 23.34 (2.65) and 25.42 (3.00). */
export const HUMAN_BODY_ANATOMY_BMI: AutoMovieHumanSexPair<readonly [number, number]> = [
  [23.3357, 2.649],
  [25.4194, 3.0004],
];
