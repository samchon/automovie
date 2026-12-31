import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { grip } from "../handling/grip";
import { UNSTATED } from "../statement/UNSTATED";
import { limbsOf } from "../whole-body/limbsOf";
import type { sized } from "../whole-body/sized";

/** The fist of a guard before the jaw of its own body, counted from that jaw. */
export function fistRaised(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  { arrives, out, ahead }: { readonly arrives: AutoMovieMotionWhen; readonly out: sized.INumber; readonly ahead: sized.INumber },
): AutoMovieMotionReach.IThrough.IPlace {
  const { arm } = limbsOf(body);
  return {
    end: AutoMovieMotionFrame.on(body, `${side}Palm`),
    arrives,
    stance: UNSTATED,
    target: grip.placeFor({
      body,
      side,
      from: {
        type: "aligned",
        place: AutoMovieMotionFrame.on(body, `${side}Jaw`),
        attitude: AutoMovieMotionFrame.on(body, "head"),
      },
      out: arm(out),
      up: 0,
      ahead: arm(ahead),
      fingers: { x: -0.0963, y: 1, z: 0.3211 },
      palm: { x: -1, y: 0, z: -0.3 },
    }),
  };
}
