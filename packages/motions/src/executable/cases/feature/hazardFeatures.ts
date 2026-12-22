import {
  AutoMovieArchetypeBox, AutoMovieArchetypeFloorHazardPatch, AutoMovieArchetypePhone, AutoMovieArchetypeStairs,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanTerrain as Terrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { socialActCase } from "../internal/socialActCase";
import {
  actingApart, actingAt, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingShows,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, gripsOn, region, siteAt, workCase } from "./workCase";

const { at, fixture, inHand, loose, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/hazardFeatures.ts", line: 19, column: 7,
};

const SIDES = ["left", "right"] as const;

/** Slips, frights, puddles and occupied hands on the stairs. None has been played yet. */
export function hazardFeatures(): readonly IMotionFeatureCase[] {
  return [...slips(), ...frights(), ...puddles(), ...stairs()];
}

function slips(): readonly IMotionFeatureCase[] {
  return SIDES.flatMap((side): readonly IMotionFeatureCase[] => {
    const foot = side === "left" ? "soleLeft" : "soleRight";
    const away: IMotionFeaturePromise = actingMoves(foot, "start", "slid", { minimum: 0.25 });
    return [
      workCase({
        name: `hazard-slip-caught-${side}`, play: Reaction.wetFloorSlipAndRecover({ ...Reaction.WET_SLIPS.recover, slipFoot: side }),
        promises: [
          actingOrder("flung", "slid", "caught", "rising"), away, actingShows("jawOpen", "slid", 0.3),
          { type: "end", base: "standing" },
        ],
      }),
      workCase({
        name: `hazard-slip-fall-${side}`, play: Reaction.wetFloorSlipAndRecover({ ...Reaction.WET_SLIPS.fall, slipFoot: side }),
        promises: [
          actingOrder("flung", "slid", "struck", "rested"), away,
          ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
            type: "contact", part, open: true, during: actingDuring("struck", "end"),
          })),
          actingPast("palmLeft", "behind", "sternum", actingAt("rested")), actingPast("palmRight", "behind", "sternum", actingAt("rested")),
          { type: "end", base: "seated" },
        ],
      }),
    ];
  });
}

function frights(): readonly IMotionFeatureCase[] {
  const place = { x: 0.6, y: 0.2, z: 1.2 };
  const stimulus = { kind: "point", frame: "world", at: place } as const;
  const back = SIDES.map((side) =>
    actingMoves(side === "left" ? "soleLeft" : "soleRight", "start", "end", { minimum: 0.25 }));
  const thrown: readonly IMotionFeaturePromise[] = [
    actingPast("palmLeft", "above", "abdomen", actingAt("backed")), actingPast("palmRight", "above", "abdomen", actingAt("backed")),
    actingShows("eyeWideLeft", "backed", 0.5),
  ];
  return [
    workCase({
      name: "hazard-startled-hop", play: Reaction.startledJumpBack(Reaction.JUMP_BACK.hop),
      promises: [
        actingOrder("loaded", "leap", "landed", "backed", "calming"), ...back, ...thrown,
        { type: "last", from: actingEvent("leap"), to: actingEvent("landed"), minimum: 0.1 },
        { type: "end", base: "standing" },
      ],
    }),
    workCase({
      name: "hazard-startled-step", play: Reaction.startledJumpBack({ ...Reaction.JUMP_BACK.step, stimulus }),
      promises: [
        actingOrder("leap", "landed", "backed", "calming"), ...back, ...thrown,
        { type: "aim", bone: "head", at: { type: "world", point: place }, during: actingAt("backed"), maximum: 20 },
        { type: "end", base: "standing" },
      ],
    }),
    ...(["plain", "asking"] as const).map((variant) => actingCase(
      `hazard-confused-${variant}`, Reaction.confusedLookAround(Reaction.CONFUSED[variant]), [
        actingOrder("carried", "lookLeftHeld", "lookRightHeld", "lookBehindHeld", "carriedEnd"),
        actingPast("nose", "left", "crown", actingAt("lookLeftHeld"), 0.02), actingPast("nose", "right", "crown", actingAt("lookRightHeld"), 0.02),
        actingShows("browOuterUpRight", "carried", 0.4),
        ...(variant === "plain" ? [] : [actingApart("palmLeft", "palmRight", actingAt("askHeld"), { minimum: 0.35 })]),
        actingMoves("soleLeft", "start", "end", { maximum: 0.01 }), actingMoves("soleRight", "start", "end", { maximum: 0.01 }),
      ],
    )),
  ];
}

function puddles(): readonly IMotionFeatureCase[] {
  const puddle = (z: number, half: number, along: number) => fixture("puddle", AutoMovieArchetypeFloorHazardPatch.create({
    ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.puddle, kind: "puddle", id: "puddle", location: LOCATION,
    footprint: [{ x: -half, z: -along }, { x: half, z: -along }, { x: half, z: along }, { x: -half, z: along }],
  }), at(0, 0, z));
  const target = world(0, 0, 3.6);
  return [
    workCase({
      name: "hazard-leap-over", props: [puddle(1.1, 0.4, 0.25)],
      play: Terrain.avoidPuddleOrDebris({ ...Terrain.LEAP_OVER, hazard: "puddle", to: target, span: 0.5 }),
      promises: [
        actingOrder("adjusted", "planted", "crossed", "followed", "arrived"),
        // Neither sole is over the water while it bears.
        { type: "past", point: { type: "world", point: { x: 0, y: 0, z: 0.85 } }, of: region("soleLeft"), along: AHEAD, during: actingAt("planted"), minimum: 0 },
        { type: "past", point: region("soleRight"), of: { type: "world", point: { x: 0, y: 0, z: 1.35 } }, along: AHEAD, during: actingAt("crossed"), minimum: 0 },
        { type: "end", base: "standing" },
      ],
    }),
    ...(["sidestepLeft", "sidestepRight"] as const).map((strategy) => workCase({
      name: `hazard-${strategy === "sidestepLeft" ? "sidestep-left" : "sidestep-right"}`, props: [puddle(1.8, 0.3, 0.3)],
      play: Terrain.avoidPuddleOrDebris({ strategy, hazard: "puddle", gap: 0.1, width: 0.6, route: { target }, carriage: Terrain.SIDESTEP }),
      promises: [
        actingOrder("carried", "glanceHeld", "carriedEnd"),
        {
          type: "apart", a: { type: "world", point: { x: 0, y: 0, z: 1.8 } }, b: region("soleLeft"),
          during: actingDuring("start", "end"), minimum: 0.3,
        },
        {
          type: "apart", a: { type: "world", point: { x: 0, y: 0, z: 1.8 } }, b: region("soleRight"),
          during: actingDuring("start", "end"), minimum: 0.3,
        },
        actingMoves("sternum", "start", "end", { minimum: 3 }),
      ],
    })),
  ];
}

function stairs(): readonly IMotionFeatureCase[] {
  const flight = fixture("stairs", AutoMovieArchetypeStairs.create({
    location: LOCATION, id: "stairs", steps: 4, tread: 0.28, riser: 0.17, mass: 40, rail: "both", occupancy: "under50",
  }, 1), at(0, 0, 0.2));
  const climb = {
    count: 4, riser: 0.17, tread: 0.28, direction: "up", on: "stairs",
    steps: { period: 0.85, swing: 0.6, settle: 0.5, clearance: 0.03, edge: 0.02 },
  } as const;
  const up: IMotionFeaturePromise = {
    type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
    from: actingEvent("start"), to: actingEvent("end"), minimum: 0.6,
  };
  return [
    workCase({
      name: "hazard-stairs-handrail", props: [flight],
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: climb, coupling: { kind: "handrail", rail: { hand: "left", point: "leftRail" }, carriage: Terrain.STAIR_BEARINGS.handrail },
      }),
      promises: [up, { type: "contact", part: "leftHand", with: "stairs", open: true, during: actingDuring("carried", "carriedEnd") }],
    }),
    workCase({
      name: "hazard-stairs-box",
      props: [flight, loose("box", AutoMovieArchetypeBox.create({
        location: LOCATION, id: "box", width: 0.34, height: 0.28, depth: 0.28, mass: 6, sideHandles: true,
      }), at(0, 1, 0.45))],
      before: SIDES.map((side) => AutoMovieMotionHumanHandling.pickUp({
        prop: "box", handle: side, hand: side, lift: 0, reach: 0.4,
      })),
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: climb,
        coupling: {
          kind: "carriedBox", performer: "a", prop: "box", leftSite: "left", rightSite: "right", at: Terrain.BOX_PLACE,
          carriage: Terrain.STAIR_BEARINGS.boxUp,
        },
      }),
      promises: [
        up, gripsOn("left", "box", "left", "carried", "carriedEnd"), gripsOn("right", "box", "right", "carried", "carriedEnd"),
        { type: "past", point: siteAt("box", "left"), of: siteAt("box", "right"), along: { x: 1, y: 0, z: 0 }, during: actingDuring("carried", "carriedEnd"), minimum: 0.2 },
      ],
    }),
    workCase({
      name: "hazard-stairs-phone",
      props: [flight, inHand("phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "grip")],
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: climb,
        coupling: {
          kind: "holdingPhone", prop: "phone", side: "right", at: Terrain.PHONE_PLACE, carriage: Terrain.STAIR_BEARINGS.phone,
          looks: Terrain.STAIR_LOOKS, ahead: 0.8,
        },
      }),
      promises: [
        up, actingOrder("carried", "readHeld", "checkHeld", "readOnHeld", "carriedEnd"),
        gripsOn("right", "phone", "grip", "carried", "carriedEnd"),
        { type: "aim", bone: "head", at: siteAt("phone", "screen"), during: actingAt("readHeld", "readOnHeld"), maximum: 25 },
      ],
    }),
  ];
}
