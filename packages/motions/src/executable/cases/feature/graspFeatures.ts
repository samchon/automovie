import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieBodyMeasure, IAutoMoviePhysicalShapeCapsule, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { fixedSites } from "../internal/fixedSites";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { UP } from "./workCase";

const LOCATION = here();

/** A bottle taken off a table, carried a step on and stood on a higher one. */
export function graspFeatures(): readonly IMotionFeatureCase[] {
  return [bottle()];
}

/**
 * The hand opens widest on the last third of its way, closes with every digit on the
 * glass, keeps it where it closed, and stands it on its mark; both feet stay while it
 * works. The tables are 15 and 10 cm under the elbow, the edges of the band for light
 * work (Grandjean, Fitting the Task to the Man).
 */
function bottle(): IMotionFeatureCase {
  const lift = 0.1;
  const distance = 0.6;
  const closed = event("pickUp", "gripClosed");
  const placed = event("putDown", "placed");
  const reaching = { type: "between", from: event("pickUp", "start"), to: closed } as const;
  const carried = { type: "between", from: closed, to: placed } as const;
  const on = (share: number): IMotionFeatureCase.IShare => ({ type: "share", from: reaching.from, to: reaching.to, share });
  const end = { type: "at", instants: [{ type: "film", bound: "end" }] } as const;
  const glass = { type: "site", prop: "bottle", site: "handle" } as const;
  const foot = { type: "site", prop: "bottle", site: "foot" } as const;
  return {
    name: "handling-grasp", location: LOCATION,
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      const elbow: number = body.shoulderHeight - body.upperArm;
      const from = station(body, elbow - 0.15, 0);
      const to = station(body, elbow - 0.1, distance);
      const track = AutoMovieMotionHumanChain.subject("a", LOCATION);
      return {
        solids: { bottle: [GLASS] },
        props: [
          rigidCaptureProp(
            { id: "bottle", location: LOCATION, points: {}, frame: socialActCase.at(from.x, from.y, from.z) },
            "glass-bottle", { mass: 0.5, centerOfMass: null, restitution: 0.2 }, [GLASS],
            [
              toolCaseContact("handle", "handle", GLASS.transform.position, { x: 0, y: 0, z: -1 }, UP, { grip: "power", aperture: 2 * GLASS.radius }),
              toolCaseContact("foot", "surface", { x: 0, y: 0, z: 0 }, UP, { x: 1, y: 0, z: 0 }),
            ],
          ),
          fixedSites.mark("mark", to),
        ],
        composition: track
          .play({ id: "stand", ...AutoMovieMotionHumanEveryday.stand({ hold: 0.4 }) })
          .play({ id: "pickUp", ...AutoMovieMotionHumanHandling.pickUp({ prop: "bottle", handle: "handle", hand: "right", lift, gripClosed: 0.15 }) })
          .play({
            id: "walk",
            ...AutoMovieMotionHumanGait.walk({
              to: { x: 0, y: 0, z: distance }, steps: { lead: "right", length: 0.35, period: 0.6, swing: 0.65, lift: 0.05 },
            }),
          })
          .play({
            id: "putDown",
            ...AutoMovieMotionHumanHandling.putDown({
              type: "world", prop: "bottle", hand: "right", to, yaw: 0, carry: 0.8, releaseSeconds: 0.2, release: 0.5, setback: 0.05, retreat: 0.05,
            }),
          })
          .play({ id: "rest", ...AutoMovieMotionHumanEveryday.stand({ hold: 0.4 }) }),
      };
    },
    promises: [
      { type: "order", instants: [closed, event("pickUp", "lifted"), placed] },
      // Jeannerod (1984), J Mot Behav 16:235: the grip is widest at 60 to 70 percent of the reach.
      {
        type: "widest", a: { type: "region", region: "thumbTipRight" }, b: { type: "region", region: "indexTipRight" },
        during: reaching, inside: { type: "between", from: on(0.6), to: on(0.7) },
      },
      { type: "clears", bones: ["rightUpperArm", "rightLowerArm", "rightHand"], prop: "bottle", during: { type: "between", from: reaching.from, to: event("pickUp", "end") } },
      { type: "wraps", side: "right", prop: "bottle", during: { type: "at", instants: [closed] } },
      { type: "contact", part: "rightHand", kind: "grip", with: "bottle", open: true, during: carried },
      { type: "stays", point: glass, on: { type: "socket", socket: "gripRight" }, during: carried },
      {
        type: "travel", measure: "height", point: glass, from: closed, to: event("pickUp", "lifted"),
        minimum: lift - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "meet", a: foot, b: { type: "site", prop: "mark", site: "at" }, during: end, within: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT },
      { type: "faces", point: foot, toward: UP, during: end, maximum: 1 },
      { type: "contact", part: "rightHand", with: "bottle", open: false, during: end },
      ...(["pickUp", "putDown"] as const).flatMap((action) => (["ballLeft", "ballRight"] as const).map((socket): IMotionFeaturePromise => ({
        type: "travel", point: { type: "socket", socket }, from: event(action, "start"), to: event(action, "end"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      }))),
      { type: "end", base: "standing" },
    ],
  };
}

function event(action: string, name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action };
}

/** Where a bottle stands on a table of this height when its near wall is 85 percent of the arm from the right shoulder. */
function station(body: IAutoMovieBodyMeasure, height: number, ahead: number): IAutoMovieVector3 {
  const drop: number = body.shoulderHeight - height - GLASS.transform.position.y;
  const arm: number = 0.85 * (body.upperArm + body.forearm);
  return { x: -body.shoulderHalfWidth, y: height, z: ahead + Math.sqrt(arm * arm - drop * drop) + GLASS.radius };
}

/** A bottle of 70 by 190 mm over its foot. */
const GLASS: IAutoMoviePhysicalShapeCapsule = {
  id: "glass", material: "glass", kind: "capsule", radius: 0.035, halfLength: 0.06, transform: socialActCase.at(0, 0.095, 0),
};
