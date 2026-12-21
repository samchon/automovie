import {
  AutoMovieArchetypePaper,
  AutoMovieArchetypePen,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanHeldTool } from "../../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A pen held over the paper lands, draws its stroke without leaving the sheet
 * and lifts off at the end.
 */
export function writingFeatures(stage?: {
  table: Omit<AutoMovieArchetypeTable.IKindParams<"bar">, "kind">;
  seed?: number;
  paper: AutoMovieArchetypePaper.ISheetParams;
  pen: AutoMovieArchetypePen.IParams;
  pickup: number;
}): readonly IMotionFeatureCase[] {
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
  return [{
    name: "handling-write-stroke",
    location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 42, column: 5 },
    performers: [{ subject: "a", body: "f-average" }],
    get placement(): NonNullable<IMotionFeatureCase["placement"]> {
      const input = need(stage, "Writing needs table, sheet and pen measurements and pickup lift.");
      const table = AutoMovieArchetypeTable.create({ ...input.table, kind: "bar" }, input.seed);
      return {
        model: table, site: "top",
        place: ({ y: top }) => ({ props: [
          AutoMovieMotionHumanObject.prop({
            id: "table",
            location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 52, column: 13 },
            subject: table,
            frame: { position: { x: 0, y: 0, z: 0.68 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
            fixed: true,
          }),
          AutoMovieMotionHumanObject.prop({
            id: "paper",
            location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 59, column: 13 },
            subject: AutoMovieArchetypePaper.create(input.paper),
            frame: { position: { x: -0.07, y: top, z: 0.39 }, rotation: AutoMovieGeometryQuaternion.identity() },
            fixed: true,
          }),
          AutoMovieMotionHumanObject.prop({
            id: "pen",
            location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 65, column: 13 },
            subject: AutoMovieArchetypePen.create(input.pen),
            frame: { position: { x: -0.22, y: top, z: 0.39 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
        ] }),
      };
    },
    get composition() {
      const { pickup } = need(stage, "Writing needs the pen pickup lift.");
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pickUp",
          location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 77, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({
            prop: "pen", handle: "grip", hand: "right", lift: pickup,
            reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35,
          }),
        })
        .play({
          id: "bring",
          location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 82, column: 11 },
          ...AutoMovieMotionHumanHandling.bring({
            width: 0, hold: 0, approach: 0.35,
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
          location: { file: "packages/motions/src/executable/cases/feature/writingFeatures.ts", line: 103, column: 11 },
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
        });
    },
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
  }];
}
