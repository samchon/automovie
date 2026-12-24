import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGymnastics } from "../../../templates/activity/sport/AutoMovieMotionHumanGymnastics";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { actPromises as See } from "../internal/actPromises";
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        if (!stage.handstand) throw new MissingMotionFeatureInput("Handstand needs fold posture, fold and inversion seconds.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "gymnastics",
          location: here(),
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
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          if (!stage.tuck) throw new MissingMotionFeatureInput("Salto needs the contracted tuck shape.");
          return AutoMovieMotionHumanChain.subject("a")
            .play({
              id: "salto",
              location: here(),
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
              location: here(),
              ...AutoMovieMotionHumanAerial.land({ recover: 0.6 }),
            });
        },
        promises: [
          { type: "order", instants: ["takeoff", "closed", "opened", "touchdown"] },
          // Once over, head first the way it is asked, tucked in between.
          {
            type: "circles", point: { type: "region", region: "crown" }, about: See.joint("a", "hips"),
            along: { x: 1, y: 0, z: 0 }, count: 1, during: { type: "between", from: "takeoff", to: "touchdown" },
          },
          See.past(["a", "crown"], See.joint("a", "hips"), { x: 0, y: 0, z: somersaults }, {
            type: "at", instants: [{ type: "share", from: "takeoff", to: "touchdown", share: 0.25 }],
          }),
          ...See.crouches("a", stage.tuck?.both?.knee ?? 0, { type: "at", instants: ["closed"] }),
          {
            type: "meet",
            a: { type: "joint", bone: "hips" },
            b: { type: "world", point: spot },
            during: { type: "at", instants: ["touchdown"] },
            on: "floor",
            within: 0.015,
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "gymnastics-platform-dive",
      location: here(),
      performers: [
        { subject: "a", body: "m-average", at: { x: 0, y: PLATFORM, z: 0 } },
      ],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "dive",
          location: here(),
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
        // It rises from the platform first, and enters hands first with the whole body above them.
        {
          type: "travel", point: See.root("a"), measure: "height", from: "takeoff", to: "apex", minimum: 0.55, maximum: 0.65,
        },
        ...(["palmLeft", "palmRight"] as const).map((palm): IMotionFeatureCase["promises"][number] => ({
          type: "past", point: { type: "region", region: palm }, of: See.world(0, WATER, 0), along: See.UP,
          during: { type: "at", instants: ["waterEntry"] }, minimum: -0.1, maximum: 0.1,
        })),
        See.past(["a", "crown"], ["a", "palmLeft"], See.UP, { type: "at", instants: ["waterEntry"] }),
        See.past(See.joint("a", "hips"), ["a", "crown"], See.UP, { type: "at", instants: ["lined", "waterEntry"] }),
        See.past(See.joint("a", "leftFoot"), See.joint("a", "hips"), See.UP, { type: "at", instants: ["lined", "waterEntry"] }),
        // The water stops it below its surface.
        See.past(See.world(0, WATER, 0), See.joint("a", "hips"), See.UP, { type: "at", instants: [{ type: "film", bound: "end" }] }),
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
