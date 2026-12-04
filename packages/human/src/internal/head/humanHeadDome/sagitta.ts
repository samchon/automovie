import type { IAutoMovieHumanHeadDome } from "@automovie/interface";
import { AutoMovieHumanHeadDomeHost } from "../../../generation/AutoMovieHumanHeadDomeHost";

export function sagitta(dome: IAutoMovieHumanHeadDome.IDome): number {
  const e: number = Math.max(...dome.extents);
  const R: number =
    typeof dome.host === "object"
      ? AutoMovieHumanHeadDomeHost.radius(dome.host)
      : (dome.host ?? e);
  return R > 0 ? (e * e) / (2 * R) : 0;
}
