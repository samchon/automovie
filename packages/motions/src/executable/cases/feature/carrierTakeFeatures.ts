import { AutoMovieArchetypeCraftTool } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A displayed object taken from where it is held up leaves its place in the
 * hand by the stated lift.
 */
export function carrierTakeFeatures(): readonly IMotionFeatureCase[] {
  return [lifted()];
}

/** A stock knitting needle displayed just above the bench height. */
function lifted(): IMotionFeatureCase {
  const measure = FamilyCaseKit.body("m-average").body.measure;
  const bench: number = measure.shoulderHeight - measure.upperArm - 0.15;
  const needle = AutoMovieMotionHumanObject.prop({
    id: "needle",
    location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 25, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeCraftTool.create({ kind: "knittingNeedle" }),
    ),
    frame: { position: { x: -0.25, y: bench, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "takeFromCarrier",
  });
  return {
    name: "handling-take-from-carrier",
    location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 39, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [needle],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "takeFromCarrier",
      location: { file: "packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts", line: 44, column: 7 },
      ...AutoMovieMotionHumanHandling.takeFromCarrier({ prop: "needle", handle: "grip", hand: "right", lift: 0.1 }),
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
  };
}
