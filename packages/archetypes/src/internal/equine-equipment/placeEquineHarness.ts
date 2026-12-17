import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";
import type { IQuadrupedBodySizes } from "../quadruped-anatomy/IQuadrupedBodySizes";
import type { IQuadrupedProportionsNose } from "../quadruped-anatomy/IQuadrupedProportionsNose";
import type { IQuadrupedProportionsPoll } from "../quadruped-anatomy/IQuadrupedProportionsPoll";
import { acrossQuadrupedBarrel } from "../quadruped-anatomy/acrossQuadrupedBarrel";
import { sizeQuadrupedBody } from "../quadruped-anatomy/sizeQuadrupedBody";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";
import { EQUINE_SADDLE_BEHIND } from "./EQUINE_SADDLE_BEHIND";
import type { IEquineHarnessPlaces } from "./IEquineHarnessPlaces";

/**
 * The places of a harness on an equid of a given size, whose vehicle takes its
 * shafts and lines from them too.
 *
 * The collar lies at the height of the point of shoulder, where the barrel is
 * narrower than at its axis, and the neck strap's foot lies on it 60 degrees
 * round from the side to the front of the chest.
 */
export function placeEquineHarness({
  body,
  withers,
  girth,
}: Pick<
  IDeclareQuadrupedBodyProps,
  "body" | "withers" | "girth"
>): IEquineHarnessPlaces {
  const size: IQuadrupedBodySizes = sizeQuadrupedBody({ body, withers, girth });
  const { strap, terret } = EQUINE_HARNESS_ESTIMATES;
  const { back, trunk, barrel, shoulder, neck, neckRadius, headRadius } = size;
  // Every equid states its poll and its nose by their places.
  const poll = body.head.poll as Readonly<IQuadrupedProportionsPoll>;
  const nose = body.head.nose as Readonly<IQuadrupedProportionsNose>;
  const { mouth } = body.head;
  const axis: number = back - barrel.halfDepth;
  const chest: number = acrossQuadrupedBarrel(barrel, shoulder.y - axis);
  const sixty: number = 60 * AutoMovieArchetypeUnits.DEGREE;
  const foot = {
    x: chest * Math.cos(sixty),
    y: shoulder.y,
    z:
      trunk / 2 +
      ((chest * barrel.halfDepth) / barrel.halfWidth) * Math.sin(sixty),
  };
  const crest = { x: 0, y: neck.y + neckRadius + strap, z: neck.z };
  const hitch = { x: 0, y: axis, z: trunk / 2 - EQUINE_SADDLE_BEHIND };
  return {
    draft: {
      x: chest,
      y: shoulder.y,
      z:
        shoulder.z +
        body.lengths.fore[0] *
          withers *
          Math.sin(body.stance.fore[0] * AutoMovieArchetypeUnits.DEGREE),
    },
    bit: {
      x: headRadius + strap,
      y: back + (poll.rise - nose.drop + mouth) * withers,
      z: trunk / 2 + (poll.ahead + nose.ahead - mouth) * withers,
    },
    foot,
    crest,
    ring: {
      x: foot.x / 2,
      y: (foot.y + crest.y) / 2,
      z: (foot.z + crest.z) / 2,
    },
    terret: { x: terret.x, y: back + terret.rise, z: hitch.z },
    hitch,
    side: barrel.halfWidth,
  };
}
