import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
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
  return [dress("hat"), dress("glasses"), tipHat(), presentHand()];
}

/** A worn hat is lifted by its brim and set back where it sat. */
function tipHat(): IMotionFeatureCase {
  const worn: IMotionFeatureCase = dress("hat");
  const hat: IMotionFeaturePoint = { type: "site", prop: "item", site: "wear" };
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    action: "tipHat",
    event,
  });
  return {
    name: "dress-tip-hat",
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 36, column: 5 },
    performers: worn.performers,
    props: worn.props,
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 42, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "item",
          handle: "hold",
          hand: "right",
          use: { tip: "wear", line: "worn", at: { region: "crown" }, round: true },
        }),
      })
      .play({
        id: "dress",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 52, column: 9 },
        ...AutoMovieMotionHumanWardrobe.dress({ item: "hat", prop: "item", hand: "right" }),
      })
      .play({
        id: "tipHat",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 57, column: 9 },
        ...AutoMovieMotionHumanWardrobe.tipHat({ prop: "item", hand: "right" }),
      }),
    promises: [
      {
        type: "order",
        instants: [at("strokeStart"), at("stroke"), at("strokeEnd")],
      },
      {
        type: "travel",
        point: hat,
        from: at("strokeStart"),
        to: at("stroke"),
        measure: "height",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      {
        type: "travel",
        point: hat,
        from: at("strokeStart"),
        to: at("strokeEnd"),
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** A hand is presented, held still for its hold, and taken back. */
function presentHand(): IMotionFeatureCase {
  const palm: IMotionFeaturePoint = { type: "socket", socket: "palmLeft" };
  return {
    name: "dress-present-hand",
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 90, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "present",
      location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 94, column: 7 },
      ...AutoMovieMotionHumanWardrobe.presentHand({ hold: 2 }),
    }),
    promises: [
      { type: "order", instants: ["ready", "relax"] },
      { type: "last", from: "ready", to: "relax", minimum: 2 },
      {
        type: "travel",
        point: palm,
        from: { type: "film", bound: "start" },
        to: "ready",
        measure: "distance",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      {
        type: "travel",
        point: palm,
        from: "ready",
        to: "relax",
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: palm,
        from: { type: "film", bound: "start" },
        to: { type: "film", bound: "end" },
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** One item taken up by its hold in the right hand and put on. */
function dress(item: IAutoMovieMotionHumanDress.Item): IMotionFeatureCase {
  const stroke: IMotionFeatureCase.Span = { type: "at", instants: ["stroke"] };
  return {
    name: `dress-${item}`,
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 133, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [dressCaseWearable(item, TAKEN)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 139, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "item",
          handle: "hold",
          hand: "right",
          use: {
            tip: "wear",
            line: "worn",
            at: { region: WORN[item] },
            round: item === "hat",
          },
        }),
      })
      .play({
        id: "dress",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 154, column: 9 },
        ...AutoMovieMotionHumanWardrobe.dress({ item, prop: "item", hand: "right" }),
      }),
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
        within: AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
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
