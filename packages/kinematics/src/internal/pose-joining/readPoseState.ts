import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { localizeRoot } from "./localizeRoot";
import { tellJoin } from "./tellJoin";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WORLD_FRAME: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const WORLD_VELOCITY: Float64Array = new Float64Array(6);

/**
 * The unknown numbers of one body in a solved pose, relative to its holder.
 *
 * @param held The link in whose frame the root is stated, or `null` for the world.
 * @returns `null` when the pose does not tell where the body is. Then the curves go from the
 *   pose before to the one behind.
 */
export function readPoseState(
  { staging }: AutoMovieKinematicsPoseJoining.IProps,
  unknown: IAutoMovieResolvedPart.IUnknown,
  held: IPoseHolder | null,
  pose: IAutoMovieResolvedPose,
  second: number,
  told: StagedFinding[],
  bodyAt: (pose: IAutoMovieResolvedPose, body: number) => IAutoMovieResolvedPose.IBody | undefined =
    (one, body) => one.bodies.find((entry) => entry.body === body),
  shared?: (pose: IAutoMovieResolvedPose, carrier: IAutoMovieResolvedPose.IBody, link: number) =>
    { readonly frame: Float64Array; readonly velocity: Float64Array } | undefined,
): IPoseState | null {
  const id: string = staging.bodies[unknown.body]!.id;
  const body = bodyAt(pose, unknown.body);
  if (!body) {
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `The pose of ${id} at ${second} s`,
      reason: `The solved pose at ${second} s does not hold ${id}, so ${id} passes it without a knot.`,
      fix: "Solve this moment for every body that gets curves.",
    }, unknown.body));
    return null;
  }
  if (!body.rates || (unknown.root && !body.velocity))
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `The rates of ${id} at ${second} s`,
      reason: `The solved pose of ${id} at ${second} s has no rates, and two values alone do not tell how the way bends between them. It rests there for an instant.`,
      fix: "Solve this moment with its rates.",
    }, unknown.body, "warning"));

  const ahead: number = unknown.root ? 7 : 0;
  const width: number = ahead + unknown.coordinates.length;
  const state: IPoseState = {
    values: new Float64Array(width),
    rates: new Float64Array(width),
  };
  unknown.coordinates.forEach((coordinate, index) => {
    state.values[ahead + index] = body.values[coordinate]!;
    state.rates[ahead + index] = body.rates?.[coordinate] ?? 0;
  });

  if (unknown.root) {
    let frame: Float64Array = WORLD_FRAME;
    let velocity: Float64Array = WORLD_VELOCITY;
    if (held) {
      const { body: number, link } = held;
      const carrier = bodyAt(pose, number);
      const known = carrier && shared?.(pose, carrier, link);
      const swept: AutoMovieKinematicsTreeSweep.ISweep | null = carrier && !known
        ? takeStaged(
            AutoMovieKinematicsTreeSweep.sweep({
              rig: staging.bodies[number]!.rig,
              pose: carrier,
              want: { links: Int32Array.of(link), velocities: true },
            }),
            told,
          )
        : null;
      if (known) {
        frame = known.frame;
        velocity = known.velocity;
      } else if (swept) {
        frame = swept.frames.subarray(7 * link, 7 * link + 7);
        velocity = swept.velocities!.subarray(6 * link, 6 * link + 6);
      } else {
        const name: string = staging.bodies[number]!.id;
        told.push(tellJoin({
          kind: "missing",
          value: second,
          expected: `The pose of ${name} at ${second} s`,
          reason: `The root of ${id} is stated in a link of ${name}, and the solved pose at ${second} s does not tell where that is. ${id} passes it without a knot.`,
          fix: "Hand on the pose of the holder with that of the held body.",
        }, number));
        return null;
      }
    }
    localizeRoot(
      body.root,
      body.velocity ?? { linear: NONE, angular: NONE },
      frame,
      velocity,
      state,
    );
  }
  return state;
}
