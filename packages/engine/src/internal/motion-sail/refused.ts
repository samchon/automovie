import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

import type { AutoMovieEngineMotionSail } from "../../motion/AutoMovieEngineMotionSail";

export function refused(
  type: AutoMovieEngineMotionSail.RefusalKind,
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<AutoMovieEngineMotionSail.RefusalKind> {
  const fixes = {
    size: "Supply dimensions in the stated range.",
    luff: "Choose a drawing heading across the wind.",
    capsize: "Reef the sail or reduce the turn rate.",
    speed: "Choose a speed in the planing range.",
    porpoise: "Move the centre of mass forward.",
  };
  return {
    success: false,
    type,
    axis,
    value,
    feasible: null,
    fix: fixes[type],
  };
}
