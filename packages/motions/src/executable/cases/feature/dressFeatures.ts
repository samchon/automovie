import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieBody,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import {
  GLASSES_WEARABLE_SPEC,
  HAT_WEARABLE_SPEC,
  type IDressWearableSpec,
  dressCaseWearable,
} from "../internal/dressCaseWearable";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface IHeadwear {
  body: IAutoMovieBody;
  pickup: number;
  dress: Omit<AutoMovieMotionHumanWardrobe.IDressRow, "prop" | "hand">;
}

interface IStage {
  hat?: IHeadwear;
  glasses?: IHeadwear;
  tip?: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.tipHat>[0], "prop" | "hand" | "brim">;
  present?: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.presentHand>[0], "side" | "hold">;
}

interface IDressCaseSpec {
  readonly item: IAutoMovieMotionHumanDress.Item;
  readonly wearable: IDressWearableSpec;
  readonly wornRegion: AutoMovieHumanoidRegion;
  readonly round: boolean;
  readonly steady: IMotionFeaturePoint;
  readonly steadied: AutoMovieHumanoidRegion;
  readonly play: (row: AutoMovieMotionHumanWardrobe.IDressRow) => IAutoMovieMotionHumanPlay;
}

const HAT_CASE: IDressCaseSpec = {
  item: "hat",
  wearable: HAT_WEARABLE_SPEC,
  wornRegion: "crown",
  round: true,
  steady: { type: "socket", socket: "palmLeft" },
  steadied: "templeLeft",
  play: AutoMovieMotionHumanWardrobe.dressHat,
};

const GLASSES_CASE: IDressCaseSpec = {
  item: "glasses",
  wearable: GLASSES_WEARABLE_SPEC,
  wornRegion: "noseBridge",
  round: false,
  steady: { type: "region", region: "indexTipLeft" },
  steadied: "earLeft",
  play: AutoMovieMotionHumanWardrobe.dressGlasses,
};

/**
 * An item taken up from before the body is carried onto the region it is worn
 * on: its wear socket meets that region at the stroke, while the free left hand
 * rests on its place on the head.
 */
export function dressFeatures(stage: IStage = {}): readonly IMotionFeatureCase[] {
  return [dress(HAT_CASE, stage), dress(GLASSES_CASE, stage), tipHat(stage), presentHand(stage)];
}

/** A worn hat is lifted by its brim and set back where it sat. */
function tipHat(stage: IStage): IMotionFeatureCase {
  const hat: IMotionFeaturePoint = { type: "site", prop: "item", site: "wear" };
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    action: "tipHat",
    event,
  });
  return {
    name: "dress-tip-hat",
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 84, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [dressCaseWearable(HAT_WEARABLE_SPEC, TAKEN, headwear(stage, "hat").body)]; },
    get composition() {
      const tip = need(stage.tip, "Hat tipping needs lifted and seated targets and approach, lift, lower and recovery seconds.");
      return putOn(HAT_CASE, stage).play({
        id: "tipHat",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 91, column: 9 },
        ...AutoMovieMotionHumanWardrobe.tipHat({ ...tip, prop: "item", hand: "right", brim: "hold" }),
      });
    },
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
function presentHand(stage: IStage): IMotionFeatureCase {
  const palm: IMotionFeaturePoint = { type: "socket", socket: "palmLeft" };
  return {
    name: "dress-present-hand",
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 125, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      const visit = need(stage.present, "Presenting the left palm needs a target and approach and recovery seconds.");
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "present",
        location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 131, column: 9 },
        ...AutoMovieMotionHumanWardrobe.presentHand({ ...visit, side: "left", hold: 2 }),
      });
    },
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
function dress(spec: IDressCaseSpec, stage: IStage): IMotionFeatureCase {
  const stroke: IMotionFeatureCase.Span = { type: "at", instants: ["stroke"] };
  return {
    name: `dress-${spec.item}`,
    location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 171, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [dressCaseWearable(spec.wearable, TAKEN, headwear(stage, spec.item).body)]; },
    get composition() { return putOn(spec, stage); },
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: "item", site: "wear" },
        b: { type: "region", region: spec.wornRegion },
        during: stroke,
      },
      {
        type: "meet",
        a: spec.steady,
        b: { type: "region", region: spec.steadied },
        during: stroke,
        within: AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
      },
    ],
  };
}

function headwear(stage: IStage, item: IAutoMovieMotionHumanDress.Item): IHeadwear {
  return need(stage[item], `Missing ${item} body, pickup lift, ready frame, approach, stroke, hold, recovery, setback and retreat.`);
}

function putOn(spec: IDressCaseSpec, stage: IStage) {
  const { pickup, dress } = headwear(stage, spec.item);
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 202, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "item", handle: "hold", hand: "right", lift: pickup, gripClosed: 0.15,
        use: { tip: "wear", line: "worn", at: { region: spec.wornRegion }, round: spec.round },
      }),
    })
    .play({
      id: "dress",
      location: { file: "packages/motions/src/executable/cases/feature/dressFeatures.ts", line: 210, column: 7 },
      ...spec.play({ ...dress, prop: "item", hand: "right" }),
    });
}

/** Where the item lies before the body, world metres. */
const TAKEN: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.35 };
