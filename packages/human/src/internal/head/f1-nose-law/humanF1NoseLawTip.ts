import type { AutoMovieHumanF1NoseLaw } from "../../../generation/AutoMovieHumanF1NoseLaw";

/** Pronasale in the nose's frame: its station from subnasale and its distance ahead of the line, by the law of cosines; the three lengths must close a triangle. */
export function humanF1NoseLawTip(nose: AutoMovieHumanF1NoseLaw.INose): [number, number] {
  const station: number = (nose.height ** 2 + nose.protrusion ** 2 - nose.bridge ** 2) / (2 * nose.height);
  const ahead: number = nose.protrusion ** 2 - station ** 2;
  if (ahead <= 0) throw new Error("nose law: the height, the protrusion and the bridge length close no triangle");
  return [station, Math.sqrt(ahead)];
}
