import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";

/**
 * The horizontal offset of a constant speed along a heading turning at a
 * constant rate, over a time.
 */
export function prepareArc(
  speed: number,
  heading: number,
  rate: number,
): (t: number) => IAutoMovieVector3 {
  if (Math.abs(rate) < 1e-9) {
    const forward: IAutoMovieVector3 = humanFrameForward(heading);
    return (t: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(forward, speed * t);
  }
  const w: number = (rate * Math.PI) / 180;
  const h0: number = (heading * Math.PI) / 180;
  const cosine: number = Math.cos(h0);
  const sine: number = Math.sin(h0);
  const scale: number = speed / w;
  return (t: number): IAutoMovieVector3 => {
    const h1: number = h0 + w * t;
    return {
      x: scale * (cosine - Math.cos(h1)),
      y: 0,
      z: scale * (Math.sin(h1) - sine),
    };
  };
}
