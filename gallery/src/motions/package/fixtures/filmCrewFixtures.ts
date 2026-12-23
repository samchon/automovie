import { AutoMovieArchetypeProductionGear as Gear } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieMotionHumanProduction as Production } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { TOP, at, bench, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/filmCrewFixtures.ts", line: 1, column: 1,
};

/** A slate is clapped, a talk is boomed on the spot and on a walk, and a camera is swung. */
export function filmCrewFixtures(): readonly MotionFixture[] {
  const { REFERENCE, create } = Gear;
  const taken = act("boomTalk", {
    boom: "boom", hand: "right", reach: 0.8, on: { type: "stand", seconds: 7 },
    aims: [aimed("first", 0.5, 0.3, 0.25), aimed("second", -0.5, 0.15, 0.3)],
  });
  const boom = loose("boom", create({ location: LOCATION, id: "boom", kind: "boomPole", ...REFERENCE.boomPole }), at(0.15, TOP, 0.425));
  return [
    work({
      // The slate faces the lens ahead, so its hinge is at the performer's right.
      props: [inHand("slate", create({ location: LOCATION, id: "slate", kind: "clapperboard", ...REFERENCE.clapperboard }), "right", "slateGrip")],
      play: act("clapSlate", {
        slate: "slate", hand: "left", shown: world(0, 1.2, 0.42), open: 45, body: { gaze: { target: siteOf("slate", "stickGrip"), recruit: "head" } },
        seconds: { raise: 0.8, reach: 0.5, lift: 0.35, ready: 0.8, snap: 0.12, pause: 0.3, lower: 0.5 },
        // Bent and with the hips low, so that the head goes out under the lens.
        exit: { target: world(1.6, 0, 0.2, 90), gait: { lean: 14, bob: { mean: -0.12, amplitude: 0 } } },
      }),
    }),
    work({ props: [bench(), boom], play: taken }),
    work({
      props: [bench(), boom], before: [taken],
      play: act("boomTalk", {
        boom: "boom", hand: "right",
        on: { type: "walk", route: { target: world(-1.6, 0, -0.3), arrivalFacing: "entry", facing: "entry" } },
        aims: [aimed("first", 0.5, 0.25, 0.25), aimed("second", -0.5, 0.2, 0.3)],
      }),
    }),
    work({
      // A short body and lens, so that one arm reaches the bar and the other the ring.
      props: [fixture("rig", create({
        location: LOCATION, id: "rig", kind: "tripodCameraRig", ...REFERENCE.tripodCameraRig, cameraDepth: 0.2, lensLength: 0.16, handleLength: 0.25,
      }), at(0.06, 0, 0.45))],
      play: act("operateCamera", {
        rig: "rig", hand: "left", bend: { knees: 15, pitch: 6 },
        // Over the finder and before it: the site looks back at the operator with its +Z up.
        brow: { type: "proportional", of: siteOf("rig", "viewfinder"), axes: "of", y: { metres: 0.09 }, z: { metres: 0.07 } },
        moves: [
          { name: "found", pan: 15, tilt: 12, focus: 40, seconds: 1.4, hold: 0.8 },
          { name: "followed", pan: -15, tilt: 0, focus: -30, seconds: 2.4, hold: 0.8 },
        ],
        seconds: { reach: 0.8, withdraw: 0.8 },
      }),
    }),
  ];
}

/** The pole over the head and turned to the mouth of a speaker, metres to the left of the middle. */
function aimed(name: string, x: number, way: number, stay: number): Production.IBoomAim {
  return {
    name, toward: world(x, 1.5, 2.3), way, stay,
    pole: {
      type: "proportional", of: { type: "site", site: "crown" }, axes: "heading", y: { shares: { forearm: 1 } }, z: { shares: { forearm: 0.9 } },
    },
  };
}
