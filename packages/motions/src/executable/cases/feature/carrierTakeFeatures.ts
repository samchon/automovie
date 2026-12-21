import { AutoMovieArchetypeCraftTool } from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { needleBench } from "./needleBench";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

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
    location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 22, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const bench = needleBench(
        model ?? AutoMovieArchetypeCraftTool.create({
          location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 26, column: 11 },
          kind: "knittingNeedle",
        }),
      );
      return [bench.needle("needle", -0.25)];
    },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "takeFromCarrier",
      location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 30, column: 7 },
      ...AutoMovieMotionHumanHandling.takeFromCarrier({
        prop: "needle",
        handle: "grip",
        hand: "right",
        lift: 0.1,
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
      {
        type: "travel",
        point: { type: "site", prop: "needle", site: "grip" },
        from: at("gripClosed"),
        to: { type: "film", bound: "end" },
        measure: "height",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  }];
}
