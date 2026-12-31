import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieModelProducts,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { takeHumanProduct } from "../takeHumanProduct";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";

/** The compiled touch and its coordinates and link frames at the instant contact starts. */
export function sampleHumanTouch(
  rig: IAutoMovieModelProducts["rig"], touch: IHumanCaptureTouch,
  compiler?: AutoMovieCompiler,
): readonly [IAutoMovieStagedMotion, IAutoMovieStagedSamplePresent] {
  const motion: IAutoMovieStagedMotion = compile(rig, touch, compiler);
  const sample = takeHumanProduct(
    `the pose of ${touch.by} on ${touch.on}`,
    AutoMovieKinematicsMotionPlaying.prepare({ motion }),
  ).read({ second: TOUCH }).bodies[0]!;
  if (sample.type !== "present") throw new Error("The person of a touch is always there.");
  return [motion, sample];
}

/** Let the figure come from its first pose to the touch and stay there, weightless on held hips. */
function compile(
  rig: IAutoMovieModelProducts["rig"],
  { on, by, hold, from }: IHumanCaptureTouch,
  compiler?: AutoMovieCompiler,
): IAutoMovieStagedMotion {
  const site = (frame: string): IAutoMovieFrameReference => ({ type: "body", body: PERSON, frame });
  const instant = (id: string, second: number) =>
    ({ type: "instant", id, at: { type: "second", second } }) as const;
  const staging: IAutoMovieStaging = {
    type: "staging", id: "touch", clearance: null, gravity: { x: 0, y: 0, z: 0 },
    tolerance: { distance: 0.0005, angle: 0.5, time: 0.001 }, end: { type: "instant", id: "close" },
    bodies: [{
      id: PERSON, rig, fixed: true,
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() }, values: from },
    }],
    statements: [
      instant("begin", 0), instant("contact", TOUCH), instant("close", 2 * TOUCH),
      {
        type: "relation", id: "touches", meet: "frames", hold, a: site(on),
        // The outward normals of two sites that touch oppose each other. Both +Z run the same way.
        b: { type: "offset", from: site(by), by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
        during: { type: "interval", from: { type: "instant", id: "contact" }, to: null },
        begin: { over: 0, approach: { from: { type: "instant", id: "begin" } } },
      },
    ],
  };
  const session: AutoMovieCompiler = compiler ?? new AutoMovieCompiler();
  try {
    return takeHumanProduct(`the touch of ${by} on ${on}`, session.staging.compile({ staging })).motion;
  } finally {
    if (!compiler) session.close();
  }
}

const PERSON: string = "person";

/** Second at which both places have met. Only the pose there is drawn. */
const TOUCH: number = 1;
