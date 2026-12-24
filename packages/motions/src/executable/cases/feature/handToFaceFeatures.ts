import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import { AutoMovieMotionHumanFace as Face } from "../../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import { actingCase, actingDuring, actingEvent, actingMeets, actingOrder } from "./actingCase";

/** The empty hand goes to a place on the face: it points at it, covers it or is drawn over it. */
export function handToFaceFeatures(): readonly IMotionFeatureCase[] {
  return [
    actingCase("hand-face-touch-nose", Face.handToFace({
      ...VISIT, hand: "right", region: "nose", contact: "touch", arrival: "atNose", strokeSeconds: 0,
    }), [
      actingOrder("atNose", "relax"),
      actingMeets("indexTipRight", "nose", actingDuring("atNose", "relax")),
    ]),
    actingCase("hand-face-cover-mouth", Face.handToFace({
      ...VISIT, hand: "left", region: "mouth", contact: "cover", arrival: "atMouth", strokeSeconds: 0,
    }), [
      actingOrder("atMouth", "relax"),
      actingMeets("palmLeft", "mouth", actingDuring("atMouth", "relax")),
    ]),
    // The palm crosses the mouth toward its own side and never leaves the skin.
    actingCase("hand-face-wipe-mouth", Face.handToFace({
      ...VISIT, hand: "right", region: "mouth", contact: "wipe", arrival: "atMouth", strokeSeconds: 0.5,
    }), [
      actingOrder("atMouth", "relax"),
      {
        type: "meet", a: spot("palmRight"), b: spot("mouth"), on: "surface",
        during: actingDuring("atMouth", "relax"),
      },
      // It is drawn over half its own breadth.
      See.goes(spot("palmRight"), actingEvent("atMouth"), actingEvent("relax"), { x: { handBreadth: -0.5 } }),
    ]),
  ];
}

function spot(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region };
}

/** Seconds there, on the face after the stroke, and back. */
const VISIT = { approach: 0.5, hold: 0.4, recover: 0.5 } as const;
