import { AutoMovieArchetypeCraftTool } from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { needleBench } from "./needleBench";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** Metres the needle is lifted. */
const LIFT = 0.1;

/**
 * A displayed object taken from where it is held up leaves its place in the
 * hand by the stated lift.
 */
export function carrierTakeFeatures(model?: IAutoMovieModelDeclaration): readonly IMotionFeatureCase[] {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "takeFromCarrier",
  });
  return [{
    name: "handling-take-from-carrier",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const bench = needleBench(
        model ?? AutoMovieArchetypeCraftTool.create({
          location: here(),
          kind: "knittingNeedle",
        }),
      );
      return [bench.needle("needle", -0.25)];
    },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "takeFromCarrier",
      location: here(),
      ...AutoMovieMotionHumanHandling.takeFromCarrier({
        prop: "needle",
        handle: "grip",
        hand: "right",
        lift: LIFT,
        reach: 0.45,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.35,
      }),
    }),
    promises: [
      {
        type: "travel",
        point: { type: "site", prop: "needle", site: "grip" },
        from: { type: "film", bound: "start" },
        to: at("gripClosed"),
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      // It rises straight by the lift it was given.
      {
        type: "travel",
        point: { type: "site", prop: "needle", site: "grip" },
        from: at("gripClosed"),
        to: at("lifted"),
        measure: "height",
        minimum: LIFT - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        maximum: LIFT + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: "needle", site: "grip" },
        from: at("gripClosed"),
        to: at("lifted"),
        measure: "floor",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  }];
}
