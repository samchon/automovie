import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ARTICULATION_TURNING } from "./ARTICULATION_TURNING";

/** Prepare the rest-frame axis and origin only for an articulation that moves. */
export function prepareMotionArticulation(
  affordance: IAutoMovieAffordance,
): ((travel: number) => AutoMovieArchetypeFrame.IMotion) | undefined {
  const { kind, frame } = affordance;
  if (ARTICULATION_TURNING.has(kind))
    return AutoMovieArchetypeFrame.prepareTurn(
      frame.translation,
      AutoMovieArchetypeFrame.axis(frame, "y"),
    );
  if (
    kind !== "slider" &&
    kind !== "button" &&
    kind !== "pedal" &&
    kind !== "trigger"
  )
    return undefined;
  const slider: boolean = kind === "slider";
  const axis: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    frame,
    slider ? "x" : "y",
  );
  const sign: number = slider ? 1 : -1;
  return (travel) => ({
    rotation: { ...AutoMovieArchetypeFrame.STILL.rotation },
    translation: AutoMovieEngineVector3.scale(axis, sign * travel),
  });
}
