import type { AutoMovieHumanF1NoseLaw } from "../../../generation/AutoMovieHumanF1NoseLaw";
import { humanF1NoseLawTip } from "./humanF1NoseLawTip";

/** The median outline's distance ahead of the line at a station from subnasale to nasion: the columella's straight line to the tip, then the dorsum's to nasion. */
export function humanF1NoseLawOutline(nose: AutoMovieHumanF1NoseLaw.INose, t: number): number {
  const [station, ahead]: [number, number] = humanF1NoseLawTip(nose);
  if (t <= 0 || t >= nose.height) return 0;
  return t <= station
    ? (ahead * t) / station
    : (ahead * (nose.height - t)) / (nose.height - station);
}
