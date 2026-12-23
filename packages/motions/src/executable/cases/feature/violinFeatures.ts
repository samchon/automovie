import {
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeViolin,
} from "@automovie/archetypes";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IViolinStage {
  violin?: Omit<AutoMovieArchetypeViolin.IParams, "location" | "id"> & { seed?: number };
  bow?: Omit<AutoMovieArchetypeInstrument.ICreateViolinBowParams, "location" | "id">;
  stroke?: Omit<AutoMovieMotionHumanMusic.IBow, "bow" | "violin" | "string" | "direction">;
}

/**
 * A held bow is drawn across the outer string from its first sound to its lift, with the
 * right hand keeping the bow. A bow drawn from its very frog across the middle of the string
 * has the end of its hair on the string's own site there.
 */
export function violinFeatures(stage: IViolinStage = {}): readonly IMotionFeatureCase[] {
  const stroke = stage.stroke ?? DEFAULT_STROKE;
  const whole = { ...stroke, travel: [0, 0.9] as const, sounding: 0 };
  return ([
    ["down", "down", stroke], ["up", "up", stroke], ["frog-down", "down", whole], ["frog-up", "up", whole],
  ] as const).map(
    ([name, direction, drawn]): IMotionFeatureCase => ({
      name: `violin-bow-${name}`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        const { seed, ...violinParams } = stage.violin ?? DEFAULT_VIOLIN;
        const bowParams = stage.bow ?? DEFAULT_BOW;
        return [
          AutoMovieMotionHumanObject.prop({
            id: "violin",
            location: here(),
            subject: AutoMovieArchetypeViolin.create(
              {
                ...violinParams,
                id: "violin",
                location: here(),
              },
              seed,
            ),
            // On the left shoulder, its neck out to the left and ahead.
            frame: socialActCase.at(0.15, 1.42, 0.15, -45),
            fixed: true,
          }),
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "bow",
              location: here(),
              subject: AutoMovieArchetypeInstrument.createViolinBow({
                ...bowParams,
                id: "bow",
                location: here(),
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
          location: here(),
          ...AutoMovieMotionHumanMusic.bowViolin({
            ...drawn,
            bow: "bow",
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
          // Most of a bow's hair of about two thirds of a metre goes by.
          minimum: 0.35,
        },
        ...(drawn === whole
          ? [{
            type: "meet" as const,
            a: { type: "site" as const, prop: "bow", site: "hairFrog" },
            b: { type: "site" as const, prop: "violin", site: "string1" },
            during: { type: "at" as const, instants: [direction === "down" ? "contact" : "lift"] },
          }]
          : []),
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
  // Between the end of the fingerboard and the bridge.
  sounding: -0.35,
  travel: [0.15, 0.85],
  clearance: 0.03,
  approach: 0.4,
  lower: 0.25,
  duration: 0.8,
  recover: 0.35,
};
