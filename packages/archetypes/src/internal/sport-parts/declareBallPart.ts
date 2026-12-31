import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { publishedSize } from "../authored-measures/publishedSize";
import { BALL_BUILD_BANDS } from "../ball-equipment/BALL_BUILD_BANDS";
import { BALL_BUILD_FORMS } from "../ball-equipment/BALL_BUILD_FORMS";
import { BALL_BUILD_REBOUNDS } from "../ball-equipment/BALL_BUILD_REBOUNDS";
import { BALL_BUILD_REFERENCE } from "../ball-equipment/BALL_BUILD_REFERENCE";
import { BALL_COLOR } from "../ball-equipment/BALL_COLOR";
import { BALL_DRESSES } from "../ball-equipment/BALL_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareRestingBall } from "./declareRestingBall";
import { dressOf } from "./dressOf";

/** A ball of a sport at the sizes of its rule, or one of its author's own. */
export function declareBallPart(
  input: AutoMovieArchetypeBall.IPartParams,
): IAutoMoviePartAssembly {
  const across = (circumference: IStandingBodies.Measure): IStandingBodies.Measure =>
    MEASURE.over(circumference, Math.PI);
  if (input.kind === undefined)
    return declareRestingBall({
      ...input,
      shape: input.shape ?? "sphere",
      diameter: input.circumference !== undefined
        ? across(input.circumference)
        : input.diameter,
      material: input.material ?? "composite",
      hollow: input.hollow ?? input.wall !== undefined,
      color: input.color ?? BALL_COLOR,
    });
  const { kind } = input;
  const form: (typeof BALL_BUILD_FORMS)[AutoMovieArchetypeBall.Kind] =
    BALL_BUILD_FORMS[kind];
  const rebound = BALL_BUILD_REBOUNDS[kind];
  const size = (
    dimension: AutoMovieArchetypeBall.Dimension,
  ): IStandingBodies.Measure | undefined => {
    const figure = BALL_BUILD_BANDS[kind][dimension];
    return figure !== undefined
      ? publishedSize(figure)
      : BALL_BUILD_REFERENCE[kind]?.[dimension];
  };
  const circumference: IStandingBodies.Measure | undefined =
    input.circumference ??
      (input.diameter === undefined ? size("circumference") : undefined);
  const base: IAutoMoviePartAssembly = declareRestingBall({
    shape: form.shape,
    diameter: circumference !== undefined
      ? across(circumference)
      : (input.diameter ?? size("diameter"))!,
    length: input.length ?? size("length"),
    massKg: (input.massKg ?? size("mass"))!,
    material: input.material ?? form.rests ?? form.material ?? "composite",
    hollow: form.hollow,
    wall: input.wall ?? form.wall,
    color: input.color ?? form.color ?? BALL_COLOR,
    restitution: input.restitution ?? (rebound === undefined ? form.restitution : undefined),
    rolling: input.rolling,
    drawing: input.drawing ?? dressOf(BALL_DRESSES[kind], "ball"),
  });
  return input.restitution === undefined && rebound !== undefined
    ? {
        ...base,
        flight: {
          restitution: { type: "rebound", drop: rebound.drop, rise: bandMiddle(rebound.rise) },
        },
      }
    : base;
}
