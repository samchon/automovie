import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";

/**
 * Every body measure of one person under its published name, supplied or
 * derived, as `AutoMovieHumanBodyAnatomy.resolve` returns it: each field of
 * `IAutoMovieHumanBodyAnatomy`, present except the breadth and the depth of
 * the forearm, which no survey took: they are there where the person states
 * them. World millimetres and percent.
 *
 * A piece reads its measures here rather than from the public input, so the
 * input can change shape while every reader keeps one record.
 */
export type IAutoMovieHumanBodyMeasures =
  & Required<Omit<IAutoMovieHumanBodyAnatomy, "forearmBreadth" | "forearmDepth">>
  & Pick<IAutoMovieHumanBodyAnatomy, "forearmBreadth" | "forearmDepth">;
