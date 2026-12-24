import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { FRAMES } from "./FRAMES";

/** Degrees, metres and quaternion units that rounding may move a part that stands still. */
const ROUNDING: number = 1e-6;

const AXES = ["flexion", "abduction", "twist"] as const;
/**
 * Find the spans over which the actions move each of these bones, and those
 * over which they move the pelvis or a leg.
 *
 * The pose is read at every frame of the film and at every event, the seconds at
 * which the body solve reads it too. A part that no two of these show apart
 * stands still in the film.
 *
 * @param events Seconds at which an action or a goal starts or ends.
 * @param read The performer as the actions state them, null where they are absent.
 */
export function findMoved(
  bones: readonly Bone[],
  { start, end }: IAutoMovieMotionInterval,
  events: readonly number[],
  read: (instant: Reader.IInstant) => Reader.ISubject | null,
): { readonly bones: ReadonlyMap<Bone, readonly IAutoMovieMotionInterval[]>; readonly pelvis: readonly IAutoMovieMotionInterval[] } {
  const looks: Set<number> = new Set([
    start,
    end,
    ...events.filter((second) => second > start && second < end),
  ]);
  for (
    let frame: number = Math.ceil(start * FRAMES);
    frame / FRAMES < end;
    ++frame
  )
    looks.add(frame / FRAMES);
  const seconds: readonly number[] = [...looks].sort((a, b) => a - b);
  const moved: Map<Bone, IAutoMovieMotionInterval[]> = new Map(
    bones.map((bone) => [bone, []]),
  );
  const pelvis: IAutoMovieMotionInterval[] = [];
  let before: Reader.ISubject | null = null;
  for (const [i, second] of seconds.entries()) {
    const now: Reader.ISubject | null = read({ filmSecond: second });
    if (before && now) {
      const span: IAutoMovieMotionInterval = {
        start: seconds[i - 1]!,
        end: second,
      };
      const [old, current] = [before, now].map((subject) =>
        new Map(subject!.motion?.pose.joints.map((joint) => [joint.bone, joint]))) as
        [Map<Bone, IAutoMovieJointPose>, Map<Bone, IAutoMovieJointPose>];
      function turned(bone: Bone): boolean {
        const a: IAutoMovieJointPose | undefined = old.get(bone);
        const b: IAutoMovieJointPose | undefined = current.get(bone);
        return a !== b &&
          AXES.some((axis) => Math.abs((a?.[axis] ?? 0) - (b?.[axis] ?? 0)) > ROUNDING);
      }
      for (const [bone, spans] of moved) if (turned(bone)) spans.push(span);
      const legs: readonly Bone[] = [...new Set([...old.keys(), ...current.keys()])].filter(
        (bone) => LEG.test(bone),
      );
      if (displaced(before.root, now.root) || legs.some(turned) ||
          displaced(carriage(before), carriage(now))) pelvis.push(span);
    }
    before = now;
  }
  return { bones: moved, pelvis };
}

const LEG: RegExp = /^hips$|(?:Leg|Foot|Toes)$/;

interface IPlace {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}

function carriage({ motion }: Reader.ISubject): IPlace | null {
  const root = motion?.pose.root;
  return root ? { position: root.translation, rotation: root.rotation } : null;
}

function displaced(a: IPlace | null, b: IPlace | null): boolean {
  if (!a || !b) return a !== b;
  return (["x", "y", "z"] as const).some((k) => Math.abs(a.position[k] - b.position[k]) > ROUNDING) ||
    (["x", "y", "z", "w"] as const).some((k) => Math.abs(a.rotation[k] - b.rotation[k]) > ROUNDING);
}
