import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { grip } from "../handling/grip";
import { UNSTATED } from "../statement/UNSTATED";
import { onPart } from "../statement/onPart";
import { limbsOf } from "../whole-body/limbsOf";

/** The fist of a guard before the jaw of its own body, counted from that jaw. */
export function fistRaised(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  place: { readonly arrives?: AutoMovieMotionWhen; readonly out?: number; readonly ahead?: number } = {},
): AutoMovieMotionReach.IThrough.IPlace {
  const { arm } = limbsOf(body);
  const { arrives = 0.35, out = 0.05, ahead = 0.28 } = place;
  return {
    end: onPart(body, `${side}Palm`),
    arrives,
    stance: UNSTATED,
    target: grip.placeFor({
      body,
      side,
      from: {
        type: "aligned",
        place: onPart(body, `${side}Jaw`),
        attitude: onPart(body, "head"),
      },
      out: arm(out),
      up: 0,
      ahead: arm(ahead),
      fingers: { x: -0.0963, y: 1, z: 0.3211 },
      palm: { x: -1, y: 0, z: -0.3 },
    }),
  };
}
