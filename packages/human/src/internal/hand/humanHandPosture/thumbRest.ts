import type { IAutoMovieHumanHandPosture } from "@automovie/interface";

import { FINGERS } from "./FINGERS";
import { RANGE } from "./RANGE";

export function thumbRest(): IAutoMovieHumanHandPosture.IThumbRestResult {
  function mean(v: readonly number[]): number {
    return v.reduce((s: number, x: number): number => s + x, 0) / v.length;
  }

  return {
    mcp: (mean(FINGERS.proximal) / RANGE.fingerMcp) * RANGE.thumbMcp,
    ip: (mean(FINGERS.pip) / RANGE.fingerPip) * RANGE.thumbIp,
  };
}
