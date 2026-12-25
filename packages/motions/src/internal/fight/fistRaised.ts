import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrip } from "../../templates/interaction/handling/AutoMovieMotionGrip";
import { UNSTATED } from "../statement/UNSTATED";
import { onPart } from "../statement/onPart";
import { limbsOf } from "../whole-body/limbsOf";

/** The fist of a guard before the jaw of its own body, counted from that jaw, a third of a second after the act sets out. */
export function fistRaised(body: IAutoMovieMotionBody, side: AutoMovieBodySide): AutoMovieMotionReach.IThrough.IPlace {
  const { arm } = limbsOf(body);
  return {
    end: onPart(body, `${side}Palm`), arrives: 0.35, stance: UNSTATED,
    target: AutoMovieMotionGrip.placeFor({
      body, side, from: { type: "aligned", place: onPart(body, `${side}Jaw`), attitude: onPart(body, "head") },
      out: arm(0.05), up: 0, ahead: arm(0.28), fingers: { x: -0.0963, y: 1, z: 0.3211 }, palm: { x: -1, y: 0, z: -0.3 },
    }),
  };
}
