import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareAddSequence } from "../human-action/prepareAddSequence";
import { prepareTrunk } from "../human-action/prepareTrunk";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IPerformanceCall } from "./IPerformanceCall";
import { rigSite } from "./retainedRigs";

/**
 * The body of a performer in the world as an action opens.
 *
 * The clock runs before any limb is solved. It therefore reads the reference
 * pose at the place where the performer stands, with the poses that earlier
 * actions added and left. Where a solve later brings a limb never enters a clock.
 */
export function bodyAtEntry(
  subject: string,
  call: IPerformanceCall,
  selection?: IHumanSelection,
): bodyAtEntry.IBody | undefined {
  const own: boolean = subject === call.performer;
  const root: Frame | undefined = selection?.entry?.(subject) ?? (own ? call.entry?.() : call.performerEntry?.(subject));
  const body: ReturnType<NonNullable<IPerformanceCall["bar"]>> = root && (own ? call.bar?.() : call.performerBar?.(subject));
  if (!root || !body?.rig.resolve || !body.rig.skeleton) return undefined;
  const { rig } = body;
  const joints: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(body.joints.map((joint) => [joint.bone, joint]));
  let added: boolean = false;
  for (const { row, parts } of selection?.previous ?? []) {
    if (row.performer !== subject || row.overlay !== null || row.interval.end > selection!.start) continue;
    const add = parts.find((part) => part.type === "add");
    if (!add) continue;
    const times: Map<string, number> = new Map(row.instants.map((item) => [item.name, item.filmSecond]));
    const entered: IAutoMovieJointPose[] = [...joints.values()];
    // The same additive curve that playback reads.
    const curve = prepareAddSequence(parts, times, root, entered, rig) ?? prepareTrunk(add, times, root, entered, rig);
    if (!curve.success) return undefined;
    for (const joint of curve.value.read(row.interval.end, true).joints) joints.set(joint.bone, joint);
    added = true;
  }
  const bones: IAutoMovieResolvedBones = !added && body.bones ||
    rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...joints.values()] });
  const place: (local: Frame) => Frame = Rigid.prepareCompose(root);
  return { root, bones, site(name) {
    const local: Frame | undefined = rigSite(rig, bones, name);
    return local && place(local);
  } };
}

/** Companion types of {@link bodyAtEntry}. */
export namespace bodyAtEntry {
  export interface IBody {
    readonly root: Frame;
    /** The bones in the frame of the root. */
    readonly bones: IAutoMovieResolvedBones;
    /** A site or a bone in the world. */
    site(name: string): Frame | undefined;
  }
}
