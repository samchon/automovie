import { AutoMovieArchetypeProductionGear as Gear } from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanProduction as Production } from "../../../templates/performance/play/AutoMovieMotionHumanProduction";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { BENCH, goesTo, gripsOn, point, region, siteAt, still, TOP, touches, UP, workCase, X } from "./workCase";

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

const LOCATION = here();

const RIGHT = { x: -1, y: 0, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/** A slate is clapped, a talk is boomed on the spot and on a walk, and a camera is swung. None has been played yet. */
export function filmCrewFeatures(): readonly IMotionFeatureCase[] {
  return [clap(), boom("stand"), boom("walk"), camera()];
}

/** The slate faces the lens ahead, so its hinge is at the performer's right. */
function clap(): IMotionFeatureCase {
  return workCase({
    name: "film-crew-clapperboard",
    props: [inHand("slate", Gear.create({ location: LOCATION, id: "slate", kind: "clapperboard", ...Gear.REFERENCE.clapperboard }), "right", "slateGrip")],
    play: Production.clapSlate({
      slate: "slate", hand: "left", shown: world(0, 1.2, 0.42), open: 45, body: { gaze: { target: siteOf("slate", "stickGrip"), recruit: "head" } },
      seconds: { raise: 0.8, reach: 0.5, lift: 0.35, ready: 0.8, snap: 0.12, pause: 0.3, lower: 0.5 },
      // Bent and with the hips low, so that the head goes out under the lens.
      exit: { target: world(1.6, 0, 0.2, 90), gait: { lean: 14, bob: { mean: -0.12, amplitude: 0 } } },
    }),
    promises: [
      actingOrder("shown", "stickHeld", "opened", "clap", "stickLeft", "lowered"),
      gripsOn("right", "slate", "slateGrip", "start", "lowered"), gripsOn("left", "slate", "stickGrip", "stickHeld", "stickLeft"),
      // The stick opens, is shut in an instant and lies again where it lay.
      goesTo("slate", "stickGrip", "stickHeld", "opened", UP, 0.15), goesTo("slate", "stickGrip", "openedLeft", "clap", DOWN, 0.15),
      still("slate", "stickGrip", "clap", "stickLeft"), still("slate", "slateGrip", "shown", "stickLeft"),
      { type: "aim", bone: "leftEye", at: siteAt("slate", "stickGrip"), during: actingAt("stickHeld", "clap"), maximum: 10 },
      { type: "travel", point: siteAt("slate", "stickGrip"), from: actingEvent("shown"), to: actingEvent("clap"), maximum: 0.005 },
      { type: "last", from: actingEvent("openedLeft"), to: actingEvent("clap"), maximum: 0.15 },
      { type: "travel", point: region("sternum"), from: actingEvent("lowered"), to: actingEvent("end"), along: X, minimum: 1.3 },
      {
        type: "travel", point: region("crown"), from: actingEvent("lowered"), measure: "height", maximum: -0.05,
        to: { type: "share", from: actingEvent("lowered"), to: actingEvent("end"), share: 0.5 },
      },
      { type: "end", base: "standing" },
    ],
  });
}

/** Metres to the left of the middle of two mouths, 1.5 metres up and 2.3 metres ahead. */
const SPEAKERS = { left: 0.5, right: -0.5 } as const;

/** From the middle of the pole, two metres up and a forearm ahead of the head, to such a mouth: 0.5 aside, 0.5 down and 2.05 ahead. */
const TOWARD = { left: { x: 0.231, y: -0.231, z: 0.945 }, right: { x: -0.231, y: -0.231, z: 0.945 } } as const;

/** The pole over the head and turned to one speaker. */
const aimed = (name: string, side: keyof typeof SPEAKERS, way: number, stay: number): Production.IBoomAim => ({
  name, toward: world(SPEAKERS[side], 1.5, 2.3), way, stay,
  pole: { type: "proportional", of: { type: "site", site: "crown" }, axes: "heading", y: { shares: { forearm: 1 } }, z: { shares: { forearm: 0.9 } } },
});

function boom(on: "stand" | "walk"): IMotionFeatureCase {
  const { boomPole } = Gear.REFERENCE;
  const taken: Production.IBoom = {
    boom: "boom", hand: "right", reach: 0.8, on: { type: "stand", seconds: 7 },
    aims: [aimed("first", "left", 0.3, 0.25), aimed("second", "right", 0.15, 0.3)],
  };
  /** The second talk is a walk to the right beside the bench, still in front of both. */
  const walking: Production.IBoom = {
    boom: "boom", hand: "right", on: { type: "walk", route: { target: world(-1.6, 0, -0.3), arrivalFacing: "entry", facing: "entry" } },
    aims: [aimed("first", "left", 0.25, 0.25), aimed("second", "right", 0.2, 0.3)],
  };
  return workCase({
    name: `film-crew-boom-${on}`,
    props: [BENCH, loose("boom", Gear.create({ location: LOCATION, id: "boom", kind: "boomPole", ...boomPole }), at(0.15, TOP, 0.425))],
    ...(on === "walk" ? { before: [Production.boomTalk(taken)] } : {}),
    play: Production.boomTalk(on === "walk" ? walking : taken),
    promises: [
      ...(on === "walk" ? [actingOrder("first", "second")] : [actingOrder("poleTaken", "first", "second")]),
      gripsOn("right", "boom", "lowerGrip", on === "walk" ? "start" : "poleTaken", "end"),
      gripsOn("left", "boom", "upperGrip", on === "walk" ? "start" : "poleTaken", "end"),
      // The capsule never comes down to where the frame ends, and goes over to who speaks.
      { type: "past", point: siteAt("boom", "micCapsule"), of: point(0, 1.75, 0), along: UP, minimum: 0, during: actingDuring("first", "end") },
      ...(on === "walk" ? [
        { type: "travel", point: region("sternum"), from: actingEvent("start"), to: actingEvent("end"), along: RIGHT, minimum: 1.3 } as const,
      ] : [
        goesTo("boom", "micCapsule", "firstLeft", "second", RIGHT, 0.25),
        // The microphone points at who speaks within 12 degrees. The two mouths are 26 degrees apart.
        ...([["first", "left"], ["second", "right"]] as const).map(([name, side]): IMotionFeaturePromise => ({
          type: "past", point: siteAt("boom", "micCapsule"), of: siteAt("boom", "upperGrip"), along: TOWARD[side], as: "share", during: actingAt(name), minimum: 0.978,
        })),
      ]),
      ...(["first", "second"] as const).map((name): IMotionFeaturePromise => ({
        type: "apart", a: siteAt("boom", "micCapsule"), b: point(SPEAKERS[name === "first" ? "left" : "right"], 1.5, 2.3), during: actingAt(name), maximum: 1.8,
      })),
      { type: "end", base: "standing" },
    ],
  });
}

function camera(): IMotionFeatureCase {
  const { create, REFERENCE } = Gear;
  return workCase({
    name: "film-crew-tripod-camera",
    // A short body and lens, so that one arm reaches the bar and the other the ring.
    props: [fixture("rig", create({
      location: LOCATION, id: "rig", kind: "tripodCameraRig", ...REFERENCE.tripodCameraRig, cameraDepth: 0.2, lensLength: 0.16, handleLength: 0.25,
    }), at(0.06, 0, 0.45))],
    play: Production.operateCamera({
      rig: "rig", hand: "left", bend: { knees: 15, pitch: 6 },
      // Over the finder and before it: the site looks back at the operator with its +Z up.
      brow: { type: "proportional", of: siteOf("rig", "viewfinder"), axes: "of", y: { metres: 0.09 }, z: { metres: 0.07 } },
      moves: [
        { name: "found", pan: 15, tilt: 12, focus: 40, seconds: 1.4, hold: 0.8 },
        { name: "followed", pan: -15, tilt: 0, focus: -30, seconds: 2.4, hold: 0.8 },
      ],
      seconds: { reach: 0.8, withdraw: 0.8 },
    }),
    promises: [
      actingOrder("held", "found", "foundLeft", "followed", "released"),
      gripsOn("left", "rig", "panHandle", "held", "released"), gripsOn("right", "rig", "focusGrip", "held", "released"),
      // The bar points back from the head, so it goes to the right as the camera turns left.
      goesTo("rig", "panHandle", "held", "found", RIGHT, 0.06), goesTo("rig", "panHandle", "foundLeft", "followed", X, 0.12),
      goesTo("rig", "focusGrip", "foundLeft", "followed", RIGHT, 0.06),
      // It goes up behind a lens that is turned down, and comes back with it.
      goesTo("rig", "panHandle", "held", "found", UP, 0.03), goesTo("rig", "panHandle", "foundLeft", "followed", DOWN, 0.03),
      { type: "apart", a: siteAt("rig", "viewfinder"), b: region("forehead"), during: actingDuring("held", "released"), maximum: 0.13 },
      touches("left", "rig", false, actingAt("end")), touches("right", "rig", false, actingAt("end")),
      { type: "end", base: "standing" },
    ],
  });
}
