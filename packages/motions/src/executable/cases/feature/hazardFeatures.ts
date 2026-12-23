import {
  AutoMovieArchetypeBox, AutoMovieArchetypeFloorHazardPatch, AutoMovieArchetypePhone, AutoMovieArchetypeStairs,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanTerrain as Terrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import {
  actingApart, actingAt, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingShows,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, gripsOn, region, siteAt, workCase, X } from "./workCase";

const { at, fixture, inHand, loose, world } = socialActCase;

const LOCATION = here();

const SIDES = ["left", "right"] as const;

/**
 * Metres to the chest joint of the average body, which is 1.76 metres tall. A look over two
 * metres turns by less than two degrees for five centimetres that the joint lies elsewhere.
 */
const CHEST: number = 1.27;

/** Slips, frights, puddles and occupied hands on the stairs. */
export function hazardFeatures(): readonly IMotionFeatureCase[] {
  return [...slips(), onForearms(), ...frights(), ...puddles(), ...stairs()];
}

/** Either foot slips, from a stance and at the end of a walk, and the body is caught or falls. */
function slips(): readonly IMotionFeatureCase[] {
  return SIDES.flatMap((side) => [false, true].flatMap((walking): readonly IMotionFeatureCase[] => {
    const name = `${side}${walking ? "-after-walk" : ""}`;
    const before = walking ? [AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 1.4 } })] : [];
    const { recover, fall } = Reaction.WET_SLIPS;
    return [
      workCase({
        name: `hazard-slip-caught-${name}`, play: Reaction.wetFloorSlipAndRecover({ ...recover, slipFoot: side }), before,
        promises: [
          actingOrder("flung", "slid", "caught", "rising"), ...slides(side, recover.slide), ...flung("caught"),
          See.tips("a", "chest", -recover.outcome.trunk.back, See.at("slid")),
          See.tips("a", "chest", recover.outcome.trunk.ahead, See.at("caught", "rising")),
          ...See.crouches("a", recover.outcome.knees.caught, See.at("caught", "rising")),
          // The feet stand wide and bear to the end.
          actingApart("soleLeft", "soleRight", actingAt("caught"), { minimum: 0.3 }),
          See.lands("a", See.during("caught", "end")),
          { type: "end", base: "standing" },
        ],
      }),
      workCase({
        name: `hazard-slip-fall-${name}`, play: Reaction.wetFloorSlipAndRecover({ ...fall, slipFoot: side }), before,
        promises: [
          actingOrder("flung", "slid", "struck", "rested"), ...slides(side, fall.slide), ...flung("slid"),
          { type: "height", bones: ["hips", "leftUpperLeg", "rightUpperLeg"], during: actingAt("slid"), minimum: 0.1 },
          ...(["leftHand", "rightHand"] as const).flatMap((part): readonly IMotionFeaturePromise[] => [
            { type: "contact", part, open: true, during: actingDuring("struck", "end") },
            { type: "height", bones: [part], during: actingDuring("struck", "end"), maximum: Tolerance.FILM_SITE },
          ]),
          {
            type: "height", bones: ["hips", "leftUpperLeg", "rightUpperLeg"], during: actingDuring("struck", "end"),
            maximum: Tolerance.FILM_SITE,
          },
          See.lands("a", See.during("struck", "end")),
          See.tips("a", "chest", fall.outcome.shapes.struck.pitch, See.at("struck")),
          See.tips("a", "chest", fall.outcome.shapes.rested.pitch, See.at("rested", "end")),
          actingPast("palmLeft", "behind", "sternum", actingAt("rested")), actingPast("palmRight", "behind", "sternum", actingAt("rested")),
          { type: "end", base: "seated" },
        ],
      }),
    ];
  }));
}

/** A trunk far enough back lands on its forearms, the elbows down with the seat. */
function onForearms(): IMotionFeatureCase {
  const { fall } = Reaction.WET_SLIPS;
  const { slid } = fall.outcome.shapes;
  const knees = { leftLowerLeg: { flexion: 32 }, rightLowerLeg: { flexion: 80 } } as const;
  return workCase({
    name: "hazard-slip-fall-forearms",
    play: Reaction.wetFloorSlipAndRecover({
      ...fall, slipFoot: "left",
      outcome: {
        ...fall.outcome, brace: "forearm",
        shapes: {
          slid, struck: { pitch: -58, joints: { neck: { flexion: 40 }, ...knees } },
          rested: { pitch: -58, joints: { neck: { flexion: 36 }, rightLowerLeg: { flexion: 82 } } },
        },
      },
    }),
    promises: [
      actingOrder("flung", "slid", "struck", "rested"), ...slides("left", fall.slide), ...flung("slid"),
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "height", bones: [`${side}LowerArm`], during: actingDuring("struck", "end"), maximum: Tolerance.FILM_SITE,
      })),
      { type: "height", bones: ["hips"], during: actingDuring("struck", "end"), maximum: Tolerance.FILM_SITE },
      See.tips("a", "chest", -58, See.at("struck", "rested", "end")),
      { type: "end", base: "seated" },
    ],
  });
}

/** The foot goes the stated way ahead and the face is shocked. */
function slides(side: AutoMovieHumanSide, metres: number): readonly IMotionFeaturePromise[] {
  return [goes(side, AHEAD, metres, "slid"), actingShows("jawOpen", "slid", 0.3)];
}

/** Each hand goes once round its shoulder, as seen from the side. */
function flung(until: string): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => ({
    type: "circles", point: region(side === "left" ? "palmLeft" : "palmRight"), about: See.joint("a", `${side}UpperArm`),
    along: X, count: 1, during: actingDuring("flung", until),
  }));
}

/** A sole is these metres farther along a direction than at the start. */
function goes(side: AutoMovieHumanSide, along: IAutoMovieVector3, metres: number, until: string): IMotionFeaturePromise {
  return {
    type: "travel", point: region(side === "left" ? "soleLeft" : "soleRight"), along,
    from: actingEvent("start"), to: actingEvent(until), minimum: metres - Tolerance.FILM_SITE, maximum: metres + Tolerance.FILM_SITE,
  };
}

function frights(): readonly IMotionFeatureCase[] {
  // Three metres to the left for every four ahead, so its direction is exact.
  const place = { x: 0.9, y: 0.2, z: 1.2 };
  const from: IAutoMovieVector3 = { x: -0.6, y: 0, z: -0.8 };
  const stimulus = { kind: "point", frame: "world", at: place } as const;
  const back = (along: IAutoMovieVector3, metres: number) => SIDES.map((side) => goes(side, along, metres, "end"));
  const sees: readonly IMotionFeaturePromise[] = [
    { type: "aim", bone: "head", at: { type: "world", point: place }, during: actingAt("backed", "calming"), maximum: 20 },
    ...See.watches("a", See.world(place.x, place.y, place.z), See.at("backed", "calming")),
  ];
  const { hop, step } = Reaction.JUMP_BACK;
  const inAir: readonly IMotionFeaturePromise[] = [
    See.flies("a", See.at(See.between("leap", "landed", 0.5))), See.lands("a", See.at("loaded", "landed", "end")),
    {
      type: "last", from: actingEvent("leap"), to: actingEvent("landed"),
      minimum: hop.way.seconds.flight - Tolerance.FILM_REFINEMENT, maximum: hop.way.seconds.flight + Tolerance.FILM_REFINEMENT,
    },
    ...See.crouches("a", hop.way.shapes.loaded.joints.leftLowerLeg.flexion, See.at("loaded")),
    ...See.crouches("a", hop.way.shapes.landed.joints.leftLowerLeg.flexion, See.at("backed")),
  ];
  const thrown: readonly IMotionFeaturePromise[] = [
    actingPast("palmLeft", "above", "abdomen", actingAt("backed")), actingPast("palmRight", "above", "abdomen", actingAt("backed")),
    actingShows("eyeWideLeft", "backed", 0.5),
  ];
  return [
    workCase({
      name: "hazard-startled-hop", play: Reaction.startledJumpBack(hop),
      promises: [
        actingOrder("loaded", "leap", "landed", "backed", "calming"), ...back({ x: 0, y: 0, z: -1 }, hop.retreat), ...thrown, ...inAir,
        actingPast("palmLeft", "ahead", "sternum", actingAt("backed"), 0.1), actingPast("palmRight", "ahead", "sternum", actingAt("backed"), 0.1),
        { type: "end", base: "standing" },
      ],
    }),
    workCase({
      name: "hazard-startled-hop-from", play: Reaction.startledJumpBack({ ...hop, stimulus }),
      promises: [
        actingOrder("loaded", "leap", "landed", "backed", "calming"), ...back(from, hop.retreat), ...thrown, ...inAir, ...sees,
        // The hips have turned to it as well.
        { type: "aim", bone: "hips", at: See.world(0.9, 0.9, 1.2), during: actingAt("backed", "end"), maximum: 2 * Tolerance.FILM_SITE_ATTITUDE },
        { type: "end", base: "standing" },
      ],
    }),
    ...SIDES.map((lead) => workCase({
      name: `hazard-startled-step-${lead}`, play: Reaction.startledJumpBack({ ...step, stimulus, way: { ...step.way, lead } }),
      promises: [
        actingOrder("leap", "landed", "backed", "calming"), ...back(from, step.retreat), ...thrown, ...sees,
        // The foot that leads is down behind while the other still stands.
        goes(lead, from, step.retreat, "landed"), goes(lead === "left" ? "right" : "left", from, 0, "landed"),
        { type: "end", base: "standing" },
      ],
    })),
    ...(["plain", "asking"] as const).map((variant) => actingCase(
      `hazard-confused-${variant}`, Reaction.confusedLookAround(Reaction.CONFUSED[variant]), [
        actingOrder("carried", "lookLeftHeld", "lookRightHeld", "lookBehindHeld", "carriedEnd"),
        actingPast("nose", "left", "crown", actingAt("lookLeftHeld"), 0.02), actingPast("nose", "right", "crown", actingAt("lookRightHeld"), 0.02),
        ...([["lookLeft", 50], ["lookRight", -50], ["lookBehind", -105]] as const).flatMap(([look, azimuth]) =>
          See.watches("a", around(azimuth), See.at(`${look}Held`, `${look}Leave`))),
        // Halfway into the first look the eyes are there and the head is not.
        ...See.watches("a", around(50), See.at(See.between("lookLeft", "lookLeftHeld", 0.5))),
        {
          type: "aim", bone: "head", at: around(50), during: See.at(See.between("lookLeft", "lookLeftHeld", 0.5)),
          minimum: 2 * Tolerance.FILM_SITE_ATTITUDE,
        },
        // The trunk turns with the look behind.
        actingPast("shoulderLeft", "ahead", "shoulderRight", actingAt("lookBehindHeld"), 0.05),
        actingShows("browOuterUpRight", "carried", 0.4),
        ...(variant === "plain" ? [] : [actingApart("palmLeft", "palmRight", actingAt("askHeld"), { minimum: 0.35 })]),
        actingMoves("soleLeft", "start", "end", { maximum: 0.01 }), actingMoves("soleRight", "start", "end", { maximum: 0.01 }),
      ],
    )),
  ];
}

/** Where `Reaction.aroundAt` lies for the average body at the origin: two metres off at the height of its chest. */
function around(azimuth: number): IMotionFeaturePoint {
  const turn: number = (azimuth * Math.PI) / 180;
  return See.world(2 * Math.sin(turn), CHEST, 2 * Math.cos(turn));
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
