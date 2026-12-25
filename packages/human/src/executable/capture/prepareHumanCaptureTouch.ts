import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
  IAutoMovieRigPose,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import { takeHumanProduct } from "../takeHumanProduct";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import { nameHumanRigValues } from "./nameHumanRigValues";

/**
 * Prepare the poses in which one place of a person's body lies on another one.
 *
 * The touch is stated between two sites of the person's own rig, and the compiler finds the
 * pose as for any staging. A place out of reach gives the nearest pose, whose gap the survey
 * of the skin then shows.
 *
 * Only the joints between both places and those that the touch states are given, by the
 * coordinates that the figure and its skin share. The skin keeps its own rest for every other joint,
 * and its contact with the soft surface comes after the pose.
 *
 * @param parameters The measures of the person. The rig is made at the first touch.
 */
export function prepareHumanCaptureTouch(
  parameters: IAutoMovieHumanParameters,
): (touch: IHumanCaptureTouch) => readonly IAutoMovieRigPose.IValue[] {
  let figure: IAutoMovieModelProducts["rig"] | undefined;
  return (touch): readonly IAutoMovieRigPose.IValue[] => {
    const rig: IAutoMovieModelProducts["rig"] = (figure ??= figureOf(parameters));
    const motion: IAutoMovieStagedMotion = compile(rig, touch);
    const numbered: RigPose.INumberedRig = motion.bodies[0]!.rig;
    const sample: IAutoMovieStagedSampleBody = takeHumanProduct(
      `the pose of ${touch.by} on ${touch.on}`,
      AutoMovieKinematicsMotionPlaying.prepare({ motion }),
    ).read({ second: TOUCH }).bodies[0]!;
    if (sample.type !== "present") throw new Error("The person of a touch is always there.");
    const { frames } = sample;
    const valuesOf: ReturnType<typeof RigPose.prepareJointValues> = RigPose.prepareJointValues(numbered);
    const given: ReadonlySet<string> = new Set([
      ...linksBetween(rig, touch), ...touch.from.map(({ of }) => of),
    ]);
    return numbered.links.flatMap(({ id }, link) =>
      given.has(id) && id in AutoMovieHumanoidBoneParents
        ? nameHumanRigValues(numbered, valuesOf(link, frames))
        : []);
  };
}

function figureOf(parameters: IAutoMovieHumanParameters): IAutoMovieModelProducts["rig"] {
  const person: IAutoMovieHumanInput = { type: "human", id: PERSON, location: LOCATION, parameters };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return takeHumanProduct("the person's rig", compiler.model.product(person, { type: "rig" }));
  } finally {
    compiler.close();
  }
}

/** Let the figure come from its first pose to the touch and stay there, weightless on held hips. */
function compile(
  rig: IAutoMovieModelProducts["rig"],
  { on, by, hold, from }: IHumanCaptureTouch,
): IAutoMovieStagedMotion {
  const site = (frame: string): IAutoMovieFrameReference => ({ type: "body", body: PERSON, frame });
  const instant = (id: string, second: number) =>
    ({ type: "instant", id, location: LOCATION, at: { type: "second", second } }) as const;
  const staging: IAutoMovieStaging = {
    type: "staging", id: "touch", location: LOCATION, clearance: null, gravity: { x: 0, y: 0, z: 0 },
    tolerance: { distance: 0.0005, angle: 0.5, time: 0.001 }, end: { type: "instant", id: "close" },
    bodies: [{
      id: PERSON, location: LOCATION, rig, fixed: true,
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, values: from },
    }],
    statements: [
      instant("begin", 0), instant("contact", TOUCH), instant("close", 2 * TOUCH),
      {
        type: "relation", id: "touches", location: LOCATION, meet: "frames", hold, a: site(on),
        // The outward normals of two sites that touch oppose each other. Both +Z run the same way.
        b: { type: "offset", from: site(by), by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
        during: { type: "interval", from: { type: "instant", id: "contact" }, to: null },
        begin: { over: 0, approach: { from: { type: "instant", id: "begin" } } },
      },
    ],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return takeHumanProduct(`the touch of ${by} on ${on}`, compiler.staging.compile({ staging })).motion;
  } finally {
    compiler.close();
  }
}

/** The links whose joints lie on the way from one site to the other. */
function linksBetween(
  { sites = [], joints = [] }: IAutoMovieModelProducts["rig"],
  { on, by }: Pick<IHumanCaptureTouch, "on" | "by">,
): readonly string[] {
  const above: ReadonlyMap<string, string> = new Map(joints.map(({ child, parent }): [string, string] => [child, parent]));
  const chain = (id: string): readonly string[] => {
    const site = sites.find((one) => one.id === id);
    const links: string[] = [];
    for (let link = site?.on.type === "link" ? site.on.id : undefined; link !== undefined; link = above.get(link)) links.push(link);
    return links;
  };
  const [one, other] = [chain(on), chain(by)];
  return [...one.filter((link) => !other.includes(link)), ...other.filter((link) => !one.includes(link))];
}

const PERSON: string = "person";

const LOCATION: IAutoMovieCompilerLocation = { file: "prepareHumanCaptureTouch.ts", line: 1, column: 1 };

/** Second at which both places have met. Only the pose there is drawn. */
const TOUCH: number = 1;
