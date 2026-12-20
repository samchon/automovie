import { AutoMovieGeometryEnvelope } from "@automovie/geometry";
/**
 * The flare's factor at a length along the line.
 *
 * @param length The line's length, mm.
 * @returns The factor at a length from the metatarsal head, in millimetres.
 */
export function humanFootToeRootFlarePrepareFactor(
  length: number,
): (
  s: number,
) => number {
  const fade: number = FADE * length;
  const smooth: (ratio: number) => number =
    AutoMovieGeometryEnvelope.prepareSmooth();
  return (s: number): number => 1 + FLARE * (1 - smooth(s / fade));
}

/**
 * The root's flare over the shaft's breadth. Convention, awaiting a published value.
 */
const FLARE: number = 0.3;

/**
 * The share of the toe's line, from its metatarsal head, the flare fades over. Convention.
 */
const FADE: number = 0.45;
