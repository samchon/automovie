import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGymnastics } from "../../../templates/activity/sport/AutoMovieMotionHumanGymnastics";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A handstand holds both palms on the floor from the inversion to the release,
 * a salto carries the hips to the spot it is given, and a dive reaches the
 * water after the line-up.
 */
export function gymnasticsFeatures(stage: {
  handstand?: Pick<AutoMovieMotionHumanGymnastics.IHandstand, "foldSeconds" | "invertSeconds" | "folded" | "inverted">;
  tuck?: Exclude<AutoMovieMotionHumanAerial.ISalto["shape"], "straight">;
} = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "gymnastics-handstand",
      location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 20, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        if (!stage.handstand) throw new MissingMotionFeatureInput("Handstand needs fold posture, fold and inversion seconds.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "gymnastics",
          location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 26, column: 11 },
          ...AutoMovieMotionHumanGymnastics.handstand({ ...stage.handstand, hold: 2 }),
        });
      },
      promises: [
        { type: "order", instants: ["handsDown", "inverted", "release"] },
        ...(["leftHand", "rightHand"] as const).map(
          (part): IMotionFeatureCase["promises"][number] => ({
            type: "contact",
            part,
            kind: "bear",
            open: true,
            during: { type: "between", from: "inverted", to: "release" },
          }),
        ),
      ],
    },
    ...(
      [
        ["front", 1, FRONT],
        ["back", -1, BACK],
      ] as const
    ).map(
      ([way, somersaults, spot]): IMotionFeatureCase => ({
        name: `gymnastics-salto-${way}`,
        location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 51, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          if (!stage.tuck) throw new MissingMotionFeatureInput("Salto needs the contracted tuck shape.");
          return AutoMovieMotionHumanChain.subject("a")
            .play({
              id: "salto",
              location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 58, column: 15 },
              ...AutoMovieMotionHumanAerial.salto({
                apex: 0.7,
                push: 0.5,
                depth: 90,
                shape: stage.tuck,
                somersaults,
                to: {
                  type: "world",
                  transform: { position: spot, rotation: UPRIGHT },
                },
              }),
            })
            .play({
              id: "land",
              location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 73, column: 15 },
              ...AutoMovieMotionHumanAerial.land({ recover: 0.6 }),
            });
        },
        promises: [
          { type: "order", instants: ["takeoff", "touchdown"] },
          {
            type: "meet",
            a: { type: "joint", bone: "hips" },
            b: { type: "world", point: spot },
            during: { type: "at", instants: ["touchdown"] },
            on: "floor",
            within: 0.015,
          },
        ],
      }),
    ),
    {
      name: "gymnastics-platform-dive",
      location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 92, column: 7 },
      performers: [
        { subject: "a", body: "m-average", at: { x: 0, y: PLATFORM, z: 0 } },
      ],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "dive",
          location: { file: "packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts", line: 99, column: 11 },
          ...AutoMovieMotionHumanAerial.dive({
            support: { kind: "ground", height: PLATFORM },
            water: WATER,
            to: {
              type: "world",
              transform: {
                position: { x: 0, y: WATER, z: 2 },
                rotation: UPRIGHT,
              },
            },
            apex: 0.6,
            push: 0.672,
            shape: {
              pitch: 180,
              joints: {
                leftUpperArm: [180, 0, 0],
                rightUpperArm: [180, 0, 0],
              },
            },
            lineup: 0.15,
            stop: 0.8,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["takeoff", "lined", "waterEntry"] },
      ],
    },
  ];
}

/** The standing salto's spots on the heading, forward and back. */
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BACK: IAutoMovieVector3 = { x: 0, y: 0, z: -0.7 };

/** No turn. */
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** Metres of the platform above the water. */
const PLATFORM: number = 10;

/** The water's level, metres. */
const WATER: number = 0;
