import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanLoop,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IClosedLoop } from "./IClosedLoop";

type PoseKeys = Extract<IHumanAction.Part, { type: "poseKeys" }>;
type Posture = PoseKeys["props"]["keys"][number]["posture"];

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });

/**
 * Close the keyed postures of one pass, so that its last key is its first.
 *
 * What is left between the two is spread over the keys in between, by a share
 * that leaves and arrives at rest. The angles close by `closure`, and the root
 * closes on each axis whose movement is stripped. Every other law starts from
 * the state it is entered in, so a pass of it already meets the one before.
 */
export function closeLoop(
  parts: readonly IHumanAction.Part[],
  instants: readonly Reader.IAnchor[],
  loop: Context.IData<IAutoMovieMotionHumanLoop>,
): IAutoMovieResult<IClosedLoop, Registry.IRelative<string>, null> {
  const times: ReadonlyMap<string, number> = new Map(
    instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const spread: boolean = loop.closure === "spread";
  const { heading, height, ground } = loop.root;
  const closed: IHumanAction.Part[] = [];
  let opening: Frame | undefined;
  for (const [index, part] of parts.entries()) {
    const keys: PoseKeys["props"]["keys"] = part.type === "poseKeys"
      ? part.props.keys
      : [];
    const first: Posture | undefined = keys[0]?.posture;
    const last: Posture | undefined = keys.at(-1)?.posture;
    const from: number | undefined = times.get(keys[0]?.time ?? "");
    const until: number | undefined = times.get(keys.at(-1)?.time ?? "");
    if (
      part.type !== "poseKeys" ||
      !first ||
      !last ||
      from === undefined ||
      until === undefined ||
      from >= until
    ) {
      closed.push(part);
      continue;
    }
    const { frame = "world", channels } = part.props;
    const root: boolean = !channels || channels.includes("root");
    const relative: boolean = frame === "entry";
    const { root: open } = first;
    const left = {
      x: open.x - last.root.x,
      y: open.y - last.root.y,
      z: open.z - last.root.z,
      yaw: turned(first.yaw - last.yaw),
    };
    // Keys in the world put every pass at one place, so nothing can go on from its end.
    if (root && !relative) {
      const moved: number = Math.hypot(
        ground.motion === "baked" ? Math.hypot(left.x, left.z) : 0,
        height.motion === "baked" ? left.y : 0,
      );
      if (moved > Film.FILM_REFINEMENT) return motionFailure("motion.loop", "conflict", moved,
        "keys in the entry frame, or a stripped movement",
        `Each pass starts at the same world place and ends ${moved.toFixed(3)} m from it.`, ["parts", index, "props", "frame"]);
      if (
        heading.motion === "baked" &&
        Math.abs(left.yaw) > Film.FILM_REFINEMENT_ANGLE
      )
        return motionFailure("motion.loop", "conflict", left.yaw, "keys in the entry frame, or a stripped heading",
          `Each pass starts at the same world heading and ends ${Math.abs(left.yaw).toFixed(1)} degrees from it.`,
          ["parts", index, "props", "frame"]);
    }
    const bones: readonly Bone[] = spread
      ? [...new Set([...Object.keys(first.joints), ...Object.keys(last.joints)])] as Bone[]
      : [];
    closed.push({ ...part, props: { ...part.props, keys: keys.map((key) => {
      const share: number = Unit.smoothstep((times.get(key.time)! - from) / (until - from));
      if (!(share > 0)) return key;
      const { posture } = key;
      const joints: { -readonly [K in keyof Posture["joints"]]: Posture["joints"][K] } = { ...posture.joints };
      for (const bone of bones) {
        const a = first.joints[bone], b = last.joints[bone], own = joints[bone];
        // A joint that one end leaves out keeps the angle it was entered with, which the pass before gives.
        if (relative && (!a || !b)) continue;
        const angle = (n: 0 | 1 | 2): number => (own?.[n] ?? 0) + share * ((a?.[n] ?? 0) - (b?.[n] ?? 0));
        if (own || !relative) joints[bone] = [angle(0), angle(1), angle(2)];
      }
      return { ...key, posture: {
        ...posture, joints,
        root: {
          x: posture.root.x + (ground.motion === "stripped" ? share * left.x : 0),
          y: posture.root.y + (height.motion === "stripped" ? share * left.y : 0),
          z: posture.root.z + (ground.motion === "stripped" ? share * left.z : 0),
        },
        yaw: posture.yaw + (heading.motion === "stripped" ? share * left.yaw : 0),
        pitch: posture.pitch + (spread ? share * turned(first.pitch - last.pitch) : 0),
        roll: posture.roll + (spread ? share * turned(first.roll - last.roll) : 0),
        ...(spread && (first.compression || last.compression) && {
          compression: (posture.compression ?? 0) + share * ((first.compression ?? 0) - (last.compression ?? 0)),
        }),
      } };
    }) } });
    if (!root || !relative) continue;
    const trunk: boolean = !channels || channels.includes("trunk");
    if (
      open.x ||
      open.y ||
      open.z ||
      first.yaw ||
      (trunk &&
      (first.pitch ||
      first.roll))
    ) {
      const turn = yaw(first.yaw);
      opening = { position: { ...open },
        rotation: trunk ? Q.multiply(Q.multiply(turn, pitch(first.pitch)), roll(first.roll)) : turn };
    }
  }
  return { success: true, value: { parts: closed, opening } };
}

/** The same turn by at most half a circle either way. */
function turned(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}
