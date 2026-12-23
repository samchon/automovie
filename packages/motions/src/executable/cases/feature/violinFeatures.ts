import {
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeViolin,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IViolinStage {
  violin?: Omit<AutoMovieArchetypeViolin.IParams, "location" | "id"> & { seed?: number };
  bow?: Omit<AutoMovieArchetypeInstrument.ICreateViolinBowParams, "location" | "id">;
  stroke?: Omit<AutoMovieMotionHumanMusic.IBow, "bow" | "violin" | "string" | "direction" | "hand">;
}

/**
 * A held bow is drawn along the outer string from its first sound to its lift,
 * with the right hand keeping the bow.
 */
export function violinFeatures(stage: IViolinStage = {}): readonly IMotionFeatureCase[] {
  return (["down", "up"] as const).map(
    (direction): IMotionFeatureCase => ({
      name: `violin-bow-${direction}`,
      location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 27, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        const { seed, ...violinParams } = stage.violin ?? DEFAULT_VIOLIN;
        const bowParams = stage.bow ?? DEFAULT_BOW;
        return [
          AutoMovieMotionHumanObject.prop({
            id: "violin",
            location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 34, column: 13 },
            subject: AutoMovieArchetypeViolin.create(
              {
                ...violinParams,
                id: "violin",
                location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 38, column: 17 },
              },
              seed,
            ),
            frame: { position: { x: 0.15, y: 1.42, z: 0.2 }, rotation: IDENTITY },
            fixed: true,
          }),
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "bow",
              location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 47, column: 15 },
              subject: AutoMovieArchetypeInstrument.createViolinBow({
                ...bowParams,
                id: "bow",
                location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 51, column: 17 },
              }),
              frame: { position: { x: -0.2, y: 1.35, z: 0.25 }, rotation: IDENTITY },
            }),
            held: { subject: "a", side: "right" as const, site: "grip" },
          },
        ];
      },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "bow",
          location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 63, column: 11 },
          ...AutoMovieMotionHumanMusic.bowViolin({
            ...(stage.stroke ?? DEFAULT_STROKE),
            bow: "bow",
            hand: "right",
            violin: "violin",
            string: "string1",
            direction,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["contact", "lift"] },
        {
          type: "travel",
          point: { type: "site", prop: "bow", site: "hairFrog" },
          from: "contact",
          to: "lift",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: ["contact", "lift"] },
        },
      ],
    }),
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const DEFAULT_VIOLIN: NonNullable<IViolinStage["violin"]> = {
  scroll: 0.09,
  mass: 0.45,
  seed: 1,
};

const DEFAULT_BOW: NonNullable<IViolinStage["bow"]> = {
  radius: 0.004,
  grip: 0.042,
  frogWidth: 0.038,
  frogDepth: 0.013,
  tipWidth: 0.01,
  ribbonThickness: 0.001,
  ribbonWidth: 0.008,
};

const DEFAULT_STROKE: NonNullable<IViolinStage["stroke"]> = {
  tilt: 15,
  sounding: 0.5,
  travel: [0.15, 0.85],
  clearance: 0.03,
  approach: 0.4,
  lower: 0.25,
  duration: 0.8,
  recover: 0.35,
};
