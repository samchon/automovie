import type {
  IAutoMovieFrameOffset,
  IAutoMovieStaging,
  IAutoMovieStagingInstant,
  IAutoMovieStagingPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createBlockRig } from "./createBlockRig";
import { createExcavatorRig } from "./createExcavatorRig";
import { goalOnLevel } from "./goalOnLevel";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { placeStand } from "./placeStand";
import { poseExcavator } from "./poseExcavator";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialVariant } from "./TrialVariant";
import { turnBy } from "./turnBy";

/** The moments in their order. Only the first one has a second. */
const MOMENTS = ["begin", "grip", "up", "over", "lay", "home"] as const;

/**
 * The machine takes a pipe by its eye from one stand and lays it on another one, a
 * quarter turn to the left.
 *
 * The hook is stiff, so the pipe does not swing. A real one hangs in a sling.
 */
export function createExcavatorPipe(scale: number, variant: TrialVariant): IAutoMovieStaging {
  const s: number = scale;
  const hook: IAutoMovieFrameOffset = offsetFrom(onBody("machine", "hook"), TRIAL_ORIGIN.position, turnBy("x", 180));
  const place = (height: number, swing: number, radius: number = 7): IAutoMovieVector3 => {
    const angle: number = (swing * Math.PI) / 180;
    return { x: radius * s * Math.sin(angle), y: height * s, z: radius * s * Math.cos(angle) };
  };
  const way = (
    from: (typeof MOMENTS)[number],
    to: (typeof MOMENTS)[number],
    points: readonly (IAutoMovieVector3 | { readonly place: IAutoMovieVector3; readonly velocity?: IAutoMovieVector3 })[],
  ): IAutoMovieStagingPath => ({
    type: "path", id: `to-${to}`, during: spanOf(atMoment(from), atMoment(to)), pace: { type: "fastest" },
    course: {
      type: "points", frame: hook, in: onBody("machine", "tracks"), attitude: { type: "free" },
      points: points.map((point) => ("place" in point ? point : { place: point })),
    },
  });
  const tall: number = 0.45 * s;
  return {
    ...TRIAL_SETTING, id: "excavator-pipe", end: atMoment("home"),
    bodies: [
      placeGround(),
      placeStand("standA", place(0.1, 0), { x: 0.4 * s, z: 0.3 * s }),
      placeStand("standB", place(0.1, 90), { x: 0.4 * s, z: 0.3 * s }, turnBy("y", 90)),
      placeBody("machine", createExcavatorRig(s), {}, true),
      placeBody("pipe", createBlockRig({
        id: "pipe", half: { x: 1.5 * s, y: tall, z: 0.15 * s }, mass: 300 * s * s * s,
        sites: [
          { id: "eye", frame: { position: { x: 0, y: tall, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
          { id: "foot", frame: { position: { x: 0, y: -tall, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.4 * s, z: 0.15 * s } },
        ],
      }), { in: onBody("standA", "top"), place: { position: { x: 0, y: tall, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0),
      ...MOMENTS.slice(1).map((id, index): IAutoMovieStagingInstant => ({
        type: "instant", id, bounds: [{ after: atMoment(MOMENTS[index] ?? "begin"), least: 0 }],
      })),
      meetAt("onA", spanOf(atMoment("begin"), atMoment("grip", 0.05)), onBody("standA", "top"), onBody("pipe", "foot")),
      {
        type: "relation", id: "hangs", during: spanOf(atMoment("grip"), atMoment("lay")), meet: "frames",
        a: hook, b: onBody("pipe", "eye"),
      },
      meetAt("onB", spanOf(atMoment("lay", -0.05)), onBody("standB", "top"), onBody("pipe", "foot")),
      way("begin", "grip", [place(1.5, 0), place(1, 0)]),
      way("grip", "up", [place(1, 0), place(2, 0)]),
      // Clamp the 7-point quarter-circle to its exact circular endpoint tangents (+X at 0 deg, -Z at 90 deg)
      // at negligible start/end speed (1e-6 * s m/s) so the natural spline keeps radial error <= 0.2 mm without
      // boundary boom/stick curvature throttling the fastest swing pace.
      way("up", "over", [0, 15, 30, 45, 60, 75, 90].map((swing) => ({
        place: place(2, swing),
        ...(swing === 0 ? { velocity: { x: 1e-6 * s, y: 0, z: 0 } } : {}),
        ...(swing === 90 ? { velocity: { x: 0, y: 0, z: -1e-6 * s } } : {}),
      }))),
      way("over", "lay", [place(2, 90), place(1, 90)]),
      way("lay", "home", [place(1, 90), place(2, 90)]),
      goalOnLevel("plumb", spanOf(atMoment("begin")), hook),
      ...(variant === "bare" ? [] : [baseOf("strokes", "machine", spanOf(atMoment("begin")), [
        { at: atMoment("begin"), values: [{ of: "boom", axis: "boom", value: 30 }, { of: "stick", axis: "stick", value: -100 }, { of: "bucket", axis: "bucket", value: -20 }, { of: "swing", axis: "swing", value: 0 }] },
        { at: atMoment("grip"), values: poseExcavator(7, 1, -90, 0) }, { at: atMoment("up"), values: poseExcavator(7, 2, -90, 0) },
        { at: atMoment("over"), values: poseExcavator(7, 2, -90, 90) }, { at: atMoment("lay"), values: poseExcavator(7, 1, -90, 90) },
        { at: atMoment("home"), values: poseExcavator(7, 2, -90, 90) },
      ])]),
    ],
  };
}
