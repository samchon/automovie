import {
  AutoMovieArchetypePaper,
  AutoMovieArchetypePen,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanHeldTool } from "../../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A pen held over the paper lands, draws its stroke without leaving the sheet
 * and lifts off at the end.
 */
export function writingFeatures(): readonly IMotionFeatureCase[] {
  return [stroke()];
}

/** The two-segment mark of the gallery's writer, on a bar table's paper. */
function stroke(): IMotionFeatureCase {
  const table = requireArchetypeFixture(
    AutoMovieArchetypeTable.create({ kind: "bar" }),
  );
  const top: number = table.affordances.find((a) => a.id === "top")!.frame
    .translation.y;
  const paper = requireArchetypeFixture(
    AutoMovieArchetypePaper.create(),
  );
  const pen = requireArchetypeFixture(AutoMovieArchetypePen.create());
  const surface: IAutoMovieMotionFrameTargetSite & { entity: string } = {
    type: "site",
    entity: "paper",
    site: "face",
  };
  const ready = { x: -0.035, y: 0.025, z: 0.025 };
  const tip: IMotionFeaturePoint = { type: "site", prop: "pen", site: "face" };
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "write",
  });
  return {
    name: "handling-write-stroke",
    location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 51, column: 5 },
    performers: [{ subject: "a", body: "f-average" }],
    props: [
      AutoMovieMotionHumanObject.prop("table", table, {
        at: { x: 0, y: 0, z: 0.68 },
        yaw: 180,
        fixed: true,
      }),
      AutoMovieMotionHumanObject.prop("paper", paper, {
        at: { x: -0.07, y: top, z: 0.39 },
        yaw: 0,
      }),
      AutoMovieMotionHumanObject.prop("pen", pen, {
        at: { x: -0.22, y: top, z: 0.39 },
        yaw: 0,
      }),
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 71, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({ prop: "pen", handle: "grip", hand: "right" }),
      })
      .play({
        id: "bring",
        location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 76, column: 9 },
        ...AutoMovieMotionHumanHandling.bring({
          hands: {
            right: {
              prop: "pen",
              site: "face",
              target: {
                type: "offset",
                of: surface,
                transform: {
                  position: ready,
                  rotation: { x: 1, y: 0, z: 0, w: 0 },
                },
              },
            },
          },
        }),
      })
      .play({
        id: "write",
        location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 96, column: 9 },
        ...AutoMovieMotionHumanHeldTool.write({
          tool: "pen",
          tip: "face",
          side: "right",
          surface,
          ready,
          first: { x: -0.035, z: 0.025 },
          segments: [
            { point: { x: -0.015, z: 0.02 }, seconds: 0.23 },
            { point: { x: 0.007, z: -0.018 }, seconds: 0.32 },
          ],
          lifted: { x: 0.007, y: 0.018, z: -0.018 },
          approach: 0.2,
          lift: 0.25,
        }),
      }),
    promises: [
      { type: "order", instants: [at("strokeStart"), at("strokeEnd")] },
      {
        type: "travel",
        point: tip,
        from: at("strokeStart"),
        to: at("strokeEnd"),
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: tip,
        from: at("strokeStart"),
        to: at("strokeEnd"),
        measure: "height",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: tip,
        from: at("strokeEnd"),
        to: { type: "film", bound: "end" },
        measure: "height",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}
