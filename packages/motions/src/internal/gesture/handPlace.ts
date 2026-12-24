import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../social-act/sided";
import type { IHandPlace } from "./IHandPlace";

/**
 * The frame of a hand's surface at a place stated for the hand that acts.
 *
 * The heading is the chest's, because a region of the skin may face straight up
 * and then has no heading of its own.
 *
 * @param side The hand that acts.
 * @param place Where the surface is, where the fingers point and what the palm
 *   faces.
 * @param surface The surface that takes the frame; the palm when absent.
 * @returns The frame, read live on the performer's own body measures.
 */
export function handPlace(
  side: AutoMovieHumanSide,
  place: IHandPlace,
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
): IAutoMovieMotionFrameTargetProportional {
  const { from, out, outMetres, up, upMetres, ahead } = place;
  const sign: number = side === "left" ? 1 : -1;
  const origin: IAutoMovieMotionFrameTarget | undefined = from === undefined
    ? undefined
    : "frame" in from
      ? from.frame
      : "reach" in from
        ? reached(side, from.reach)
        : {
            type: "site",
            site: "region" in from ? from.region : sided(from.side, side),
          };
  function distance(
    measure: "shoulderHalfWidth" | "forearm",
    share: number | undefined,
    metres?: number,
  ): IAutoMovieMotionFrameTargetProportional.IDistance | undefined {
    if (origin === undefined && share === undefined && metres === undefined)
      return undefined;
    return {
      ...(origin === undefined ? {} : { from: origin }),
      ...(share === undefined ? {} : { shares: { [measure]: share } }),
      ...(metres === undefined ? {} : { metres }),
    };
  }
  const x = distance(
    "shoulderHalfWidth",
    out === undefined ? undefined : sign * out,
    outMetres === undefined ? undefined : sign * outMetres,
  );
  const y = distance("forearm", up, upMetres);
  const z = distance("forearm", ahead);
  const fingers = mirrored(sign, place.fingers);
  const palm = mirrored(sign, place.palm);
  return {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    ...(x === undefined ? {} : { x }),
    ...(y === undefined ? {} : { y }),
    ...(z === undefined ? {} : { z }),
    // A fingertip and the knuckles point along +Y; the palm and the pads face it.
    facing: surface === "fist" || surface.endsWith("Tip")
      ? { y: fingers, z: palm, exact: "y" }
      : { z: fingers, y: palm },
  };
}

/** The end of the arm on its line out of the shoulder. */
function reached(
  side: AutoMovieHumanSide,
  { out, up, stretch }: IHandPlace.IReach,
): IAutoMovieMotionFrameTarget {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "shoulder",
    side,
  };
  return {
    type: "extended",
    limb: "arm",
    side,
    share: stretch,
    of: {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      x: { from: shoulder },
      y: { from: shoulder },
      z: { from: shoulder },
      yaw: side === "left" ? out : -out,
      pitch: -up,
    },
  };
}

/** A direction of the acting hand in the performer's own left and right. */
function mirrored(
  sign: number,
  { x, y, z }: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: x === 0 ? 0 : sign * x, y, z };
}
