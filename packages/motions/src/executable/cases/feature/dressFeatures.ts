import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanDress,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { dressCaseWearable } from "../internal/dressCaseWearable";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * An item taken up from before the body is carried onto the region it is worn
 * on: its wear socket meets that region at the stroke, while the free left hand
 * rests on its place on the head.
 */
export function dressFeatures(): readonly IMotionFeatureCase[] {
  return (["hat", "glasses"] as const).map(dress);
}

/** One item taken up by its hold in the right hand and put on. */
function dress(item: IAutoMovieMotionHumanDress.Item): IMotionFeatureCase {
  const stroke: IMotionFeatureCase.Span = { type: "at", instants: ["stroke"] };
  return {
    name: `dress-${item}`,
    performers: [{ subject: "a", body: "m-average" }],
    props: [dressCaseWearable(item, TAKEN)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: {
          prop: "item",
          handle: "hold",
          hand: "right",
          use: {
            tip: "wear",
            line: "worn",
            at: { region: WORN[item] },
            round: item === "hat",
          },
        },
      })
      .play({
        name: "dress",
        template: AutoMovieMotionHumanWardrobe.dress,
        params: { item, prop: "item", hand: "right" },
      }).node,
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: "item", site: "wear" },
        b: { type: "region", region: WORN[item] },
        during: stroke,
      },
      {
        type: "meet",
        a: STEADY[item],
        b: { type: "region", region: STEADIED[item] },
        during: stroke,
        within: AutoMovieCoreFilmTolerance.SELF,
      },
    ],
  };
}

/** The head region each item is worn on. */
const WORN: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, AutoMovieHumanoidRegion>
> = {
  hat: "crown",
  glasses: "noseBridge",
};

/** The part of the free left hand that steadies the head, by item. */
const STEADY: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, IMotionFeaturePoint>
> = {
  hat: { type: "socket", socket: "palmLeft" },
  glasses: { type: "region", region: "indexTipLeft" },
};

/** The head region the free left hand rests on, by item. */
const STEADIED: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, AutoMovieHumanoidRegion>
> = {
  hat: "templeLeft",
  glasses: "earLeft",
};

/** Where the item lies before the body, world metres. */
const TAKEN: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.35 };
