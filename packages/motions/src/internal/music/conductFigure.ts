import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HALF as CONDUCT_FIGURE_HALF } from "./conduct-figure/HALF";
import { FIGURES as CONDUCT_FIGURE_FIGURES } from "./conduct-figure/FIGURES";

/*
 * A conducting figure laid in the performer's frontal plane: its centre a
 * forearm and six tenths of an upper arm ahead of the body, 0.1 m below the
 * shoulders and half a shoulder half-width toward the baton's side; each beat's
 * ictus at its meter's shares of the figure's half width (toward the body's
 * middle) and half height (`conductFigure.HALF`), cycling through the meter;
 * and the top at the figure's full half height above its centre.
 * Parameter posture: The entry's root and heading.
 * Parameter measure: The performer's measure.
 * Parameter side: The baton hand.
 * Parameter meter: The meter whose figure is beaten.
 * Parameter count: How many beats.
 * Returns: The ictuses and the top, world metres.
 */
export function conductFigure(
  posture: Pick<IAutoMovieMotionHumanPosture, ConductFigurePosture>,
  measure: IAutoMovieMotionHumanBody["measure"],
  side: AutoMovieHumanSide,
  meter: IAutoMovieMotionHumanConduct.Meter,
  count: number,
): IConductFigure {
  const inward: number = side === "right" ? 1 : -1;
  const frame: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({
      origin: { x: posture.root.x, y: 0, z: posture.root.z },
      yaw: posture.yaw,
    });
  const aside: number = -inward * measure.shoulderHalfWidth * 0.5;
  const height: number = measure.shoulderHeight - 0.1;
  const ahead: number = measure.forearm + measure.upperArm * 0.6;
  function place(x: number, y: number): IAutoMovieVector3 {
    return frame({
      x: aside + inward * x * CONDUCT_FIGURE_HALF,
      y: height + y * CONDUCT_FIGURE_HALF,
      z: ahead,
    });
  }
  const figure: readonly (readonly [number, number])[] =
    CONDUCT_FIGURE_FIGURES[meter];
  const ictus: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < count; ++k) {
    const share: readonly [number, number] = figure[k % figure.length]!;
    ictus.push(place(share[0], share[1]));
  }
  return { ictus, top: place(0, 1) };
}

/*
 * The alternatives of `ConductFigurePosture`'s site.
 */
type ConductFigurePosture = "root" | "yaw";

/*
 * The record of `IConductFigure`'s site.
 */
interface IConductFigure {
  /*
   * Each beat's ictus, world metres, in order.
   */
  ictus: IAutoMovieVector3[];

  /*
   * The figure's top, where the preparation starts, world metres.
   */
  top: IAutoMovieVector3;
}
