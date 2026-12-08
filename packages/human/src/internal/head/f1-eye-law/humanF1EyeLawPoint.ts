import type { AutoMovieHumanF1EyeLaw } from "../../../generation/AutoMovieHumanF1EyeLaw";
import { humanF1EyeLawMargin } from "./humanF1EyeLawMargin";

/** A margin's point in the level frame at a direction. */
export function humanF1EyeLawPoint(eye: AutoMovieHumanF1EyeLaw.IEye, degrees: number, blink: number = 0): AutoMovieHumanF1EyeLaw.P2 {
  const r: number = humanF1EyeLawMargin(eye, degrees, blink);
  return [
    -r * Math.cos((degrees * Math.PI) / 180),
    r * Math.sin((degrees * Math.PI) / 180),
  ];
}
