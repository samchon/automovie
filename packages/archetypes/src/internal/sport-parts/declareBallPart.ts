import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { BALL_BUILD_BANDS } from "../ball-equipment/BALL_BUILD_BANDS";
import { BALL_BUILD_FORMS } from "../ball-equipment/BALL_BUILD_FORMS";
import { BALL_BUILD_REFERENCE } from "../ball-equipment/BALL_BUILD_REFERENCE";
import { BALL_DRESSES } from "../ball-equipment/BALL_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareRestingBall } from "./declareRestingBall";
import { dressOf } from "./dressOf";

/** A ball of a sport at the sizes of its rule, or one of its author's own. */
export function declareBallPart(
  input: AutoMovieArchetypeBall.IPartParams,
): IAutoMoviePartAssembly {
  const across = (circumference: IStandingBodies.Measure): IStandingBodies.Measure =>
    M.times(1 / Math.PI, circumference);
  if (input.kind === undefined)
    return declareRestingBall({
      shape: input.shape ?? "sphere",
      diameter: input.circumference !== undefined
        ? across(input.circumference)
        : input.diameter,
      length: input.length,
      massKg: input.massKg,
      material: input.material ?? "composite",
      drawing: input.drawing,
    });
  const { kind } = input;
  const form: (typeof BALL_BUILD_FORMS)[AutoMovieArchetypeBall.Kind] =
    BALL_BUILD_FORMS[kind];
  const size = (
    dimension: AutoMovieArchetypeBall.Dimension,
  ): number | undefined => {
    const figure = BALL_BUILD_BANDS[kind][dimension];
    return figure !== undefined
      ? publishedSize(figure)
      : BALL_BUILD_REFERENCE[kind]?.[dimension];
  };
  const circumference: IStandingBodies.Measure | undefined =
    input.circumference ??
      (input.diameter === undefined ? size("circumference") : undefined);
  return declareRestingBall({
    shape: form.shape,
    diameter: circumference !== undefined
      ? across(circumference)
      : (input.diameter ?? size("diameter"))!,
    length: input.length ?? size("length"),
    massKg: (input.massKg ?? size("mass"))!,
    material: input.material ?? form.rests ?? form.material ?? "composite",
    // The drawn cover of an oval ball is stated for one that lies along its own `X`, while
    // the turned solid of one stands along `Y`.
    drawing: input.drawing ??
      (form.shape === "oval" ? undefined : dressOf(BALL_DRESSES[kind], "ball")),
  });
}
