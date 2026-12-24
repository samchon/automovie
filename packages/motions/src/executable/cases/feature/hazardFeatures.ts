import {
  AutoMovieArchetypeBox, AutoMovieArchetypeFloorHazardPatch, AutoMovieArchetypePhone, AutoMovieArchetypeStairs,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanTerrain as Terrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { actPromises as See } from "../internal/actPromises";
import { gaitPromises } from "../internal/gaitPromises";
import { socialActCase } from "../internal/socialActCase";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { facePromises } from "../internal/facePromises";
import {
  actingApart, actingAt, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast,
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
          actingApart("soleLeft", "soleRight", actingAt("caught"), { minimum: 1.55, per: HANDS }),
          See.lands("a", See.during("caught", "end")),
          { type: "end", base: "standing" },
        ],
      }),
      workCase({
        name: `hazard-slip-fall-${name}`, play: Reaction.wetFloorSlipAndRecover({ ...fall, slipFoot: side }), before,
        promises: [
          actingOrder("flung", "slid", "struck", "rested"), ...slides(side, fall.slide), ...flung("slid"),
          // The seat is a hand's breadth or more in the air as the foot has slid out, on the average body.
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
  return [goes(side, AHEAD, metres, "slid"), ...facePromises(GESTURE_FACES.shocked, actingAt("flung", "slid"))];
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
    // The eyes take about 15 degrees of a look before the head goes along.
    { type: "aim", bone: "head", at: { type: "world", point: place }, during: actingAt("backed", "calming"), maximum: 15 + Tolerance.FILM_SITE_ATTITUDE },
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
    ...facePromises(GESTURE_FACES.shocked, actingAt("backed", "calming")),
  ];
  return [
    workCase({
      name: "hazard-startled-hop", play: Reaction.startledJumpBack(hop),
      promises: [
        actingOrder("loaded", "leap", "landed", "backed", "calming"), ...back({ x: 0, y: 0, z: -1 }, hop.retreat), ...thrown, ...inAir,
        actingPast("palmLeft", "ahead", "sternum", actingAt("backed"), { minimum: 1.15, per: HAND_BREADTHS }), actingPast("palmRight", "ahead", "sternum", actingAt("backed"), { minimum: 1.15, per: HAND_BREADTHS }),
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
        actingPast("nose", "left", "crown", actingAt("lookLeftHeld"), { minimum: 0.25, per: HAND_BREADTHS }), actingPast("nose", "right", "crown", actingAt("lookRightHeld"), { minimum: 0.25, per: HAND_BREADTHS }),
        ...([["lookLeft", 50], ["lookRight", -50], ["lookBehind", -105]] as const).flatMap(([look, azimuth]) =>
          See.watches("a", around(azimuth), See.at(`${look}Held`, `${look}Leave`))),
        // Halfway into the first look the eyes are there and the head is not.
        ...See.watches("a", around(50), See.at(See.between("lookLeft", "lookLeftHeld", 0.5))),
        {
          type: "aim", bone: "head", at: around(50), during: See.at(See.between("lookLeft", "lookLeftHeld", 0.5)),
          minimum: 2 * Tolerance.FILM_SITE_ATTITUDE,
        },
        // The trunk turns with the look behind.
        actingPast("shoulderLeft", "ahead", "shoulderRight", actingAt("lookBehindHeld"), { minimum: 0.6, per: HAND_BREADTHS }),
        ...facePromises(Reaction.CONFUSED[variant].face, actingAt("carried", "carriedEnd")),
        ...(variant === "plain" ? [] : [actingApart("palmLeft", "palmRight", actingAt("askHeld"), { minimum: 1.85, per: HANDS })]),
        actingMoves("soleLeft", "start", "end", { maximum: Tolerance.FILM_SITE }), actingMoves("soleRight", "start", "end", { maximum: Tolerance.FILM_SITE }),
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
  // From the floor before the water, or at the end of a walk up to it.
  const leaps = [false, true].flatMap((walking) => SIDES.map((lead): IMotionFeatureCase => {
    const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const middle: number = walking ? 3.1 : 1.1;
    const half: number = 0.25;
    const sole = (side: AutoMovieHumanSide) => region(side === "left" ? "soleLeft" : "soleRight");
    // The middle of a sole stays half a foot away from the water it does not touch.
    const dry = { minimum: 0.5, per: { measures: ["footLength"] } } as const;
    return workCase({
      name: `hazard-leap-over-${lead}${walking ? "-after-walk" : ""}`, props: [puddle(middle, 0.4, half)],
      before: walking ? [AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } })] : [],
      play: Terrain.avoidPuddleOrDebris({ ...Terrain.LEAP_OVER, lead, hazard: "puddle", to: world(0, 0, middle + 2.5), span: 2 * half }),
      promises: [
        actingOrder("adjusted", "planted", "crossed", "followed", "arrived"),
        {
          type: "past", point: See.world(0, 0, middle - half), of: sole(other), along: AHEAD, during: actingAt("planted"), ...dry,
        },
        {
          type: "past", point: See.world(0, 0, middle - half), of: sole(lead), along: AHEAD, during: actingAt("adjusted", "planted"), ...dry,
        },
        ...([[lead, "crossed"], [other, "followed"], [lead, "arrived"]] as const).map(([side, landed]): IMotionFeaturePromise => ({
          type: "past", point: sole(side), of: See.world(0, 0, middle + half), along: AHEAD, during: actingAt(landed), ...dry,
        })),
        // The foot is as high as the stride states halfway over the water.
        { type: "height", bones: [`${lead}Foot`], during: See.at(See.between("planted", "crossed", 0.5)), minimum: Terrain.LEAP_OVER.lift - Tolerance.FILM_SITE },
        // The eyes are on the water before the stride.
        ...See.watches("a", See.siteOf("puddle", "center"), See.at(See.between("adjusted", "planted", 0.5))),
        { type: "end", base: "standing" },
      ],
    });
  }));
  return [
    ...leaps,
    ...(["sidestepLeft", "sidestepRight"] as const).map((strategy) => workCase({
      name: `hazard-${strategy === "sidestepLeft" ? "sidestep-left" : "sidestep-right"}`, props: [puddle(1.8, 0.3, 0.3)],
      play: Terrain.avoidPuddleOrDebris({ strategy, hazard: "puddle", gap: 0.1, width: 0.6, route: { target }, carriage: Terrain.SIDESTEP }),
      promises: [
        actingOrder("carried", "glanceHeld", "carriedEnd"),
        ...(["soleLeft", "soleRight"] as const).flatMap((sole) =>
          gaitPromises.goesRound(region(sole), { x: 0, z: 1.8 }, { x: 0.3, z: 0.3 }, 0.15, actingDuring("start", "end"))),
        // It passes on the side that is asked for.
        {
          type: "past", point: See.joint("a", "hips"), of: See.world(0, 0, 0), along: strategy === "sidestepLeft" ? X : { x: -1, y: 0, z: 0 },
          during: See.at(See.between("start", "end", 0.5)), minimum: 0.3,
        },
        ...See.watches("a", See.siteOf("puddle", "center"), See.at("glanceHeld")),
        See.arrives("a", 0, 3.6, See.at("end")),
      ],
    })),
  ];
}

function stairs(): readonly IMotionFeatureCase[] {
  const treads: number = 4, riser: number = 0.17, tread: number = 0.28;
  const model = AutoMovieArchetypeStairs.create({
    location: LOCATION, id: "stairs", steps: treads, tread, riser, mass: 40, rail: "both", occupancy: "under50",
  }, 1);
  // The person stands before the first nosing, on the floor or on the landing.
  const nosing: number = 0.2;
  const flight = fixture("stairs", model, at(0, 0, nosing));
  const descent = fixture("stairs", model, at(0, -treads * riser, nosing + (treads - 1) * tread, 180));
  const climb = {
    count: treads, riser, tread, direction: "up", on: "stairs",
    steps: { period: 0.85, swing: 0.6, settle: 0.5, clearance: 0.03, edge: 0.02 },
  } as const;
  const goes = (way: 1 | -1): IMotionFeaturePromise => ({
    type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("end"),
    minimum: way * treads * riser - Tolerance.FILM_SITE, maximum: way * treads * riser + Tolerance.FILM_SITE,
  });
  const up = goes(1), down = goes(-1);
  const boxHeight: number = 0.28;
  const box = loose("box", AutoMovieArchetypeBox.create({
    location: LOCATION, id: "box", width: 0.34, height: boxHeight, depth: 0.28, mass: 6, sideHandles: true,
  }), at(0, 1, 0.45));
  return [
    workCase({
      name: "hazard-stairs-handrail", props: [flight],
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: climb, coupling: { kind: "handrail", rail: { hand: "left", point: "leftRail" }, carriage: Terrain.STAIR_BEARINGS.handrail },
      }),
      promises: [up, { type: "contact", part: "leftHand", with: "stairs", open: true, during: actingDuring("carried", "carriedEnd") }],
    }),
    workCase({
      name: "hazard-stairs-handrail-down", props: [descent],
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: { ...climb, direction: "down" },
        // The bar on the model's left is on the right of somebody who comes down.
        coupling: { kind: "handrail", rail: { hand: "right", point: "leftRail" }, carriage: Terrain.STAIR_BEARINGS.handrail },
      }),
      promises: [down, { type: "contact", part: "rightHand", with: "stairs", open: true, during: actingDuring("carried", "carriedEnd") }],
    }),
    workCase({
      name: "hazard-stairs-box-down", props: [descent, box],
      before: SIDES.map((side) => AutoMovieMotionHumanHandling.pickUp({
        prop: "box", handle: side, hand: side, lift: 0, reach: 0.4,
      })),
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: { ...climb, direction: "down" },
        coupling: {
          kind: "carriedBox", performer: "a", prop: "box", leftSite: "left", rightSite: "right", at: Terrain.BOX_PLACE,
          carriage: Terrain.STAIR_BEARINGS.boxDown,
        },
      }),
      promises: [
        down, gripsOn("left", "box", "left", "carried", "carriedEnd"), gripsOn("right", "box", "right", "carried", "carriedEnd"),
        level("box"),
        // The body leans back against the load.
        See.past(See.joint("a", "hips"), See.joint("a", "neck"), AHEAD, See.at("carried")),
      ],
    }),
    workCase({
      name: "hazard-stairs-box",
      props: [flight, box],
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
        {
          type: "past", point: siteAt("box", "left"), of: siteAt("box", "right"), along: X, as: "share", during: actingDuring("carried", "carriedEnd"),
          minimum: Math.cos(Tolerance.FILM_SITE_ATTITUDE * Math.PI / 180),
        },
        level("box"),
        // Its underside stays above the highest tread, so it strikes none of them.
        {
          type: "past", point: siteAt("box", "left"), of: siteAt("stairs", `step${treads}`), along: See.UP,
          during: actingDuring("carried", "carriedEnd"), minimum: boxHeight,
        },
      ],
    }),
    ...[false, true].map((railed) => workCase({
      name: railed ? "hazard-stairs-phone-rail" : "hazard-stairs-phone",
      props: [flight, inHand("phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "grip")],
      play: Terrain.stairsWithHandrailOrLoad({
        stairs: climb,
        coupling: {
          kind: "holdingPhone", prop: "phone", side: "right", at: Terrain.PHONE_PLACE, carriage: Terrain.STAIR_BEARINGS.phone,
          looks: Terrain.STAIR_LOOKS, tread: { type: "site", entity: "stairs", site: "step3" },
          ...(railed ? { rail: { hand: "left", point: "leftRail" } } : {}),
        },
      }),
      promises: [
        up, actingOrder("carried", "readHeld", "checkHeld", "readOnHeld", "carriedEnd"),
        gripsOn("right", "phone", "grip", "carried", "carriedEnd"),
        ...See.watches("a", siteAt("phone", "screen"), actingAt("readHeld", "readOnHeld")),
        ...See.watches("a", siteAt("stairs", "step3"), actingAt("checkHeld")),
        // Beside the share of the eyes, so near a thing lies lower from the joint of the head than from the eyes.
        { type: "aim", bone: "head", at: siteAt("phone", "screen"), during: actingAt("readHeld", "readOnHeld"), maximum: 15 + 2 * Tolerance.FILM_SITE_ATTITUDE },
        ...(railed ? [
          { type: "contact", part: "leftHand", with: "stairs", open: true, during: actingDuring("carried", "carriedEnd") } as const,
        ] : []),
      ],
    })),
  ];
}

/** Both grips of a box carried between two hands stay at one height. */
function level(prop: string): IMotionFeaturePromise {
  return {
    type: "past", point: siteAt(prop, "left"), of: siteAt(prop, "right"), along: See.UP,
    during: actingDuring("carried", "carriedEnd"), minimum: -Tolerance.FILM_SITE, maximum: Tolerance.FILM_SITE,
  };
}
