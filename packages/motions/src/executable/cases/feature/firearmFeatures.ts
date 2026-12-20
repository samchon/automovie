import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFirearm } from "../../../templates/firearm/AutoMovieMotionHumanFirearm";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A pistol drawn from beside the hip is taken by its grip and lifted clear; a
 * pistol in hand is holstered and let go, brought to each carriage and kept
 * in hand, and fired, the trigger breaking before the muzzle rises; empty
 * hands surrender onto the head.
 */
export function firearmFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "firearm-draw",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 24, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [pistol()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "draw",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 29, column: 9 },
        ...AutoMovieMotionHumanFirearm.draw({ prop: "gun", hand: "right" }),
      }),
      promises: [
        gripped({ type: "film", bound: "end" }, true),
        {
          type: "travel",
          point: { type: "site", prop: "gun", site: "grip" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: LIFT - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      name: "firearm-holster",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 46, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [inHand()],
      // The holster at the right hip, beside the hips' joint.
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "holster",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 52, column: 9 },
        ...AutoMovieMotionHumanFirearm.holster({
          prop: "gun",
          hand: "right",
          on: {
            bone: "hips",
            offset: { position: { x: -0.2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        }),
      }),
      promises: [
        gripped({ type: "film", bound: "start" }, true),
        gripped({ type: "film", bound: "end" }, false),
      ],
    },
    ...(["aim", "highReady", "lowReady"] as const).map(
      (carriage): IMotionFeatureCase => ({
        name: `firearm-present-${carriage}`,
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 70, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        props: [inHand()],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "present",
          location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 75, column: 11 },
          ...AutoMovieMotionHumanFirearm.present({ gun: "gun", target: TARGET, carriage, hold: 0.6 }),
        }),
        promises: [
          {
            type: "order",
            instants: [at("present", "presented"), { type: "film", bound: "end" }],
          },
          gripped(at("present", "presented"), true),
        ],
      }),
    ),
    {
      name: "firearm-fire",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 89, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [inHand()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "fire",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 94, column: 9 },
        ...AutoMovieMotionHumanFirearm.fire({ gun: "gun", target: TARGET }),
      }),
      promises: [
        { type: "order", instants: [at("fire", "break"), at("fire", "risen")] },
        gripped(at("fire", "risen"), true),
      ],
    },
    {
      name: "firearm-surrender",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 104, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "surrender",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 108, column: 9 },
        ...AutoMovieMotionHumanFirearm.surrender({ hold: 1.2 }),
      }),
      promises: (["leftHand", "rightHand"] as const).map((part) => ({
        type: "contact",
        part,
        open: true,
        during: {
          type: "between",
          from: at("surrender", "surrendered"),
          to: { type: "film", bound: "end" },
        },
      })),
    },
  ];
}

/** The right hand grips the pistol, or no longer does, at an instant. */
function gripped(
  instant: IMotionFeatureCase.Instant,
  open: boolean,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: "gun",
    open,
    during: { type: "at", instants: [instant] },
  };
}

/** An event of the shooter's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A full-size self-loading pistol beside the right hip. */
function pistol(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "gun",
    location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 149, column: 5 },
    subject: requireArchetypeFixture(AutoMovieArchetypeHandgun.create({ frame: "fullSize" })),
    frame: { position: { x: -0.2, y: 0.95, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: false,
  });
}

/** The pistol held in the right hand by its grip. */
function inHand(): IAutoMovieMotionPerformance.IProp {
  return { ...pistol(), held: { subject: "a", side: "right", site: "grip" } };
}

/** A mark 5 m ahead at eye height. */
const TARGET: IAutoMovieMotionTargetPoint = {
  kind: "point",
  at: { x: 0, y: 1.5, z: 5 },
  frame: "world",
};

/** How far `AutoMovieMotionHumanFirearm.draw` promises to lift the gun clear, metres. */
const LIFT: number = 0.15;
