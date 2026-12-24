import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieJointPose,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";
import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { takeHumanProduct } from "../takeHumanProduct";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";

/**
 * Prepare the poses in which one place of a person's body lies on another one.
 *
 * The touch is stated between two sites of the person's own rig, and the compiler finds the
 * pose as for any staging. A place out of reach gives the nearest pose, whose gap the survey
 * of the skin then shows.
 *
 * Only the joints between both places and those that the touch states are given, in the clinical
 * angles that the figure and its skin share. The skin keeps its own rest for every other joint,
 * and its contact with the soft surface comes after the pose.
 *
 * @param parameters The measures of the person. The rig is made at the first touch.
 */
export function prepareHumanCaptureTouch(
  parameters: IAutoMovieHumanParameters,
): (touch: IHumanCaptureTouch) => IAutoMovieJointPose[] {
  let figure: IFigure | undefined;
  return (touch): IAutoMovieJointPose[] => {
    const { rig, bones }: IFigure = (figure ??= figureOf(parameters));
    const motion: IAutoMovieStagedMotion = compile(rig, touch);
    const links: ReadonlyMap<string, number> = new Map(
      motion.bodies[0]!.rig.links.map(({ id }, i): [string, number] => [id, i]),
    );
    const sample: IAutoMovieStagedSampleBody = takeHumanProduct(
      `the pose of ${touch.by} on ${touch.on}`,
      AutoMovieKinematicsMotionPlaying.prepare({ motion }),
    ).read({ second: TOUCH }).bodies[0]!;
    if (sample.type !== "present") throw new Error("The person of a touch is always there.");
    const { frames } = sample;
    const turnOf = (link: string): IAutoMovieQuaternion => {
      const [x, y, z, w] = frames.subarray(7 * links.get(link)! + 3);
      return { x: x!, y: y!, z: z!, w: w! };
    };
    const given: ReadonlySet<string> = new Set([
      ...linksBetween(rig, touch), ...touch.from.map(({ of }) => of),
    ]);
    return rig.joints!.flatMap(({ child, parent }): readonly IAutoMovieJointPose[] => {
      const bone: IAutoMovieBone | undefined = bones.get(child);
      if (bone === undefined || !given.has(child)) return [];
      const name: AutoMovieHumanoidBone = bone.bone as AutoMovieHumanoidBone;
      const read = AutoMovieGeometryKinematicsOperations.prepareDecomposeJointRotation(
        bone.axes ?? AutoMovieHumanoidJointAxes[name] ?? AutoMovieGeometryDefaultJointAxes,
        AutoMovieHumanoidRestFrame[name],
        { bone: bone.bone, constraint: bone.constraint },
      );
      return [{ bone: bone.bone, ...read(Q.multiply(Q.inverse(turnOf(parent)), turnOf(child))) }];
    });
  };
}

/** What a touch needs of a person. */
interface IFigure {
  readonly rig: IAutoMovieModelProducts["rig"];

  /** The bones of the shared skeleton by their names, which the links of the rig have too. */
  readonly bones: ReadonlyMap<string, IAutoMovieBone>;
}

function figureOf(parameters: IAutoMovieHumanParameters): IFigure {
  const person: IAutoMovieHumanInput = { type: "human", id: PERSON, location: LOCATION, parameters };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const { skeleton } = takeHumanProduct("the person's skeleton", compiler.model.product(person, { type: "humanoid" }));
    return {
      rig: takeHumanProduct("the person's rig", compiler.model.product(person, { type: "rig" })),
      bones: new Map(skeleton.bones.map((bone): [string, IAutoMovieBone] => [bone.bone, bone])),
    };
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
