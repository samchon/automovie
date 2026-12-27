import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { SHOT_BANDS } from "../sport-implements/SHOT_BANDS";
import { SHOT_REFERENCE } from "../sport-implements/SHOT_REFERENCE";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { declareRestingBall } from "./declareRestingBall";
import { dressOf } from "./dressOf";

/** The shot of the men's or the women's shot put. */
export function declareShotPart({
  kind = "men",
  diameter = bandMiddle(SHOT_BANDS[kind].diameter!),
  massKg = SHOT_REFERENCE[kind].mass,
  material = "iron",
  drawing = dressOf(SPORT_DRESSES.shot, "shot"),
}: AutoMovieArchetypeShot.IPartParams = {}): IAutoMoviePartAssembly {
  return declareRestingBall({ shape: "sphere", diameter, massKg, material, drawing });
}
