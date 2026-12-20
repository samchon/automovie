import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanProp,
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
      performers: [{ subject: "a", body: "m-average" }],
      props: [pistol()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "draw",
        template: AutoMovieMotionHumanFirearm.draw,
        params: { prop: "gun", hand: "right" },
      }).node,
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
      performers: [{ subject: "a", body: "m-average" }],
      props: [inHand()],
      // The holster at the right hip, beside the hips' joint.
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "holster",
        template: AutoMovieMotionHumanFirearm.holster,
        params: {
          prop: "gun",
          hand: "right",
          on: {
            bone: "hips",
            offset: { position: { x: -0.2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        },
      }).node,
      promises: [
        gripped({ type: "film", bound: "start" }, true),
        gripped({ type: "film", bound: "end" }, false),
      ],
    },
    ...(["aim", "highReady", "lowReady"] as const).map(
      (carriage): IMotionFeatureCase => ({
        name: `firearm-present-${carriage}`,
        performers: [{ subject: "a", body: "m-average" }],
        props: [inHand()],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "present",
          template: AutoMovieMotionHumanFirearm.present,
          params: { gun: "gun", target: TARGET, carriage, hold: 0.6 },
        }).node,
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
      performers: [{ subject: "a", body: "m-average" }],
      props: [inHand()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "fire",
        template: AutoMovieMotionHumanFirearm.fire,
        params: { gun: "gun", target: TARGET },
      }).node,
      promises: [
        { type: "order", instants: [at("fire", "break"), at("fire", "risen")] },
        gripped(at("fire", "risen"), true),
      ],
    },
    {
      name: "firearm-surrender",
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "surrender",
        template: AutoMovieMotionHumanFirearm.surrender,
        params: { hold: 1.2 },
      }).node,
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
function pistol(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "gun",
    requireArchetypeFixture(AutoMovieArchetypeHandgun.create({ frame: "fullSize" })),
    { at: { x: -0.2, y: 0.95, z: 0.2 }, yaw: 0, fixed: false },
  );
}

/** The pistol held in the right hand by its grip. */
function inHand(): IAutoMovieMotionHumanProp {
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
