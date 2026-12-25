import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrip } from "../../templates/interaction/handling/AutoMovieMotionGrip";
import { UNSTATED } from "../statement/UNSTATED";
import { onPart } from "../statement/onPart";
import { limbsOf } from "../whole-body/limbsOf";

/** The fist of a guard before the jaw of its own body, counted from the chest, a third of a second after the act sets out. */
export function fistRaised(body: IAutoMovieMotionBody, side: AutoMovieBodySide): AutoMovieMotionReach.IThrough.IPlace {
  const { leg } = limbsOf(body);
  return {
    end: onPart(body, `${side}Palm`), arrives: 0.35, stance: UNSTATED,
    target: AutoMovieMotionGrip.placeFor({ body, side, out: leg(0.118), up: leg(0.289), ahead: leg(0.321), fingers: { x: -0.0963, y: 1, z: 0.3211 }, palm: { x: -1, y: 0, z: -0.3 } }),
  };
}
