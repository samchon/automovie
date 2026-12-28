import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { BALL_DRESSES } from "../ball-equipment/BALL_DRESSES";
import { WATER_POLO_BALL_BANDS } from "../ball-equipment/WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_COLOR } from "../ball-equipment/WATER_POLO_BALL_COLOR";
import { WATER_POLO_BALL_WOMEN } from "../ball-equipment/WATER_POLO_BALL_WOMEN";
import { declareRestingBall } from "./declareRestingBall";
import { dressOf } from "./dressOf";

/** The ball of the men's or the women's game of water polo. */
export function declareWaterPoloBallPart({
  game = "men",
  circumference,
  massKg,
  material = "rubber",
  color = WATER_POLO_BALL_COLOR,
  drawing = dressOf(BALL_DRESSES.waterPolo, "ball"),
  ...traits
}: AutoMovieArchetypeWaterPoloBall.IPartParams = {}): IAutoMoviePartAssembly {
  const rule = game === "women" ? WATER_POLO_BALL_WOMEN : WATER_POLO_BALL_BANDS;
  return declareRestingBall({
    ...traits,
    shape: "sphere",
    diameter: M.times(1 / Math.PI, circumference ?? bandMiddle(rule.circumference)),
    massKg: massKg ?? bandMiddle(rule.mass),
    material,
    hollow: true,
    color,
    drawing,
  });
}
