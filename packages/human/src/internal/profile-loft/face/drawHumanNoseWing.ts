import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanNose } from "./IHumanNose";

/** Finest cell as a share of the length of the nose's underside, 0.6 mm at 19.7 mm. */
const DETAIL_SHARE: number = 0.03;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.4, 0.8];
/** Points round a section. */
const POINTS: number = 20;

/** A section across the wing. `aside` counts from the midline to its middle, where the widest one is 1. The rest are shares of the length. */
interface ISection {
  readonly aside: number;
  readonly ahead: number;
  /** Its upper edge at the groove and its lower one, both out of the nose. */
  readonly top: number;
  readonly rim: number;
  /** From its middle to its outer side. */
  readonly thick: number;
}
/**
 * From the side of the tip round the nostril to the foot of the wing on the cheek.
 *
 * ESTIMATE: a wing 10 mm high on a nose 32.6 mm wide, whose rim runs level behind the subnasale. Its foot
 * lies 12.9 mm behind the subnasale in women and 15.0 in men (Arnett et al. 1999, Am J Orthod Dentofacial Orthop
 * 116:239-253), 0.64 and 0.71 of the way to the tip.
 */
const SECTIONS: readonly ISection[] = [
  { aside: 0.62, ahead: 0.47, top: -0.4, rim: -0.07, thick: 0.095 },
  { aside: 0.86, ahead: 0.22, top: -0.58, rim: -0.09, thick: 0.115 },
  { aside: 1, ahead: -0.06, top: -0.7, rim: -0.12, thick: 0.125 },
  { aside: 0.99, ahead: -0.3, top: -0.73, rim: -0.19, thick: 0.125 },
  { aside: 0.84, ahead: -0.5, top: -0.67, rim: -0.3, thick: 0.115 },
];
/** The wing starts inside the tip and ends so far under the skin of the cheek. */
const START: readonly [aside: number, ahead: number, out: number] = [0.4, 0.62, -0.22];
const END: readonly [aside: number, under: number, out: number] = [0.6, 0.25, -0.48];
/** Over its middle the wing leans to the ridge by this much for each millimetre. */
const LEAN: number = 0.25;
/**
 * The nostril is cut out of the wing, so the inner side of each section lies in the opening, this share of its half breadth from
 * its middle. There the lower edge comes down to the underside, and the section keeps its height by this power of its round.
 */
const INNER = { from: 0.45, rim: 0.05, full: 0.25 } as const;

/** Draw the left wing of the nose from its outer side in to the nostril. */
export function drawHumanNoseWing({ half, long, place, skin, nostril }: IHumanNose): IHumanSkinSketch {
  const widest: ISection = SECTIONS.reduce((wide, section) => (section.aside > wide.aside ? section : wide));
  const reach: number = half - widest.thick * long;
  const middles: readonly (readonly [left: number, ahead: number])[] = SECTIONS.map(({ aside, ahead }) => [aside * reach, ahead * long]);
  const from: readonly [number, number] = [START[0] * reach, START[1] * long];
  const foot: ISection = SECTIONS.at(-1)!;
  const to: readonly [number, number] = [
    END[0] * reach, Math.min(foot.ahead * long, skin(END[0] * reach, END[2] * long)) - END[1] * long,
  ];
  const rows: AutoMovieVector3Tuple[][] = SECTIONS.map(({ top, rim, thick }, i) => {
    const [[a, b], [left, ahead], [c, d]] = [middles[i - 1] ?? from, middles[i]!, middles[i + 1] ?? to];
    // Square to the way round the nostril, out of the nose.
    const [aside, on]: readonly number[] = V.unit([b - d, c - a, 0])!;
    const far: number = AutoMovieGeometryMath.hypot(left - nostril.left, ahead - nostril.ahead);
    const inward: number = Math.max(0, 1 - INNER.from * nostril.breadth / 2 / far);
    return Array.from({ length: POINTS }, (_, k) => {
      const turn: number = 2 * Math.PI * k / POINTS;
      const [across, up]: [number, number] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
      const inside: number = Math.max(0, -across);
      const low: number = rim + inside * (INNER.rim - rim);
      const high: number = (inside > 0 ? Math.sign(up) * AutoMovieGeometryMath.pow(Math.abs(up), INNER.full) : up) * (low - top) / 2;
      const out: number = ((top + low) / 2 + high) * long;
      const [x, z]: [number, number] = inside > 0
        ? [left + inside * inward * (nostril.left - left), ahead + inside * inward * (nostril.ahead - ahead)]
        : [left + across * thick * long * aside!, ahead + across * thick * long * on!];
      return place(x + LEAN * Math.min(0, high * long), z, out);
    });
  });
  return {
    detail: Math.max(DETAIL_BOUNDS[0], Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * long)),
    start: place(from[0], from[1], START[2] * long), end: place(to[0], to[1], END[2] * long), rows,
  };
}
