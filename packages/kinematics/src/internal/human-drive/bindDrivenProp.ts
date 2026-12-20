import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieModelProducts as Model,
  IAutoMovieModelReader as Reader,
  IAutoMovieMotionPose as Pose,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveModel } from "./IDriveModel";
import type { IDriveTrack } from "./IDriveTrack";
import type { IDrivenProp } from "./IDrivenProp";
import { prepareDriveBound } from "./prepareDriveBound";
import { prepareDriveStation } from "./prepareDriveStation";
import { prepareDriveTrack } from "./prepareDriveTrack";

export function bindDrivenProp(
  prop: IRetainedProps["declarations"][number],
  model: IDriveModel,
  inputs: ReadonlyMap<string, readonly IDriveInput[]>,
): Result<IDrivenProp, Finding, null> {
  const tracks: Map<string, IDriveTrack> = new Map();
  const joints: Map<string, Model.IJoint> = new Map(model.joints.map((joint) => [joint.id, joint]));
  const errors: Finding[] = [];
  for (const [id, rows] of inputs) {
    const path: (string | number)[] = [...rows[0]!.path, "articulation"];
    if (prop.tracks?.some((item) => item.articulation === id))
      errors.push(...motionFailure("motion.drive", "conflict", id, "one source of travel",
        "A prop track already controls this articulation.", path).errors);
    const joint: Model.IJoint | undefined = joints.get(id);
    if (joint?.axes.length !== 1) {
      errors.push(...motionFailure("motion.drive", joint ? "service" : "reference", id,
        "a single-axis articulation on " + prop.id, "This joint cannot take one travel coordinate.", path).errors);
      continue;
    }
    const track: Result<IDriveTrack, Finding, null> = prepareDriveTrack(rows, joint.axes[0]!);
    if (track.success) tracks.set(id, track.value);
    else errors.push(...track.errors);
  }
  if (errors.length) return { success: false, value: null, errors };

  // Model admission checks transmission ranges. Submit the independent
  // extrema together so conflicting reversible inputs cannot pass separately.
  for (const field of ["min", "max"] as const) {
    const findings: readonly Finding[] = model.validate(Object.fromEntries(
      Array.from(tracks, ([id, track]) => [id, [track[field]]]),
    ));
    if (findings.length) return { success: false, value: null, errors: findings };
  }
  const fixed: boolean = !(prop.held || prop.worn || prop.mounted || prop.mate);
  return { success: true, value: {
    frame: fixed ? prop.frame : undefined,
    station: fixed ? prepareDriveStation(model, tracks, prop.frame) : () => undefined,
    travels(second): Pose["travels"] {
      return Object.fromEntries(Array.from(tracks, ([id, track]) => [id, track.at(second)]));
    },
    site(name, second, root) {
      const state: Reader.IState = Object.fromEntries(Array.from(tracks, ([id, track]) => [id, [track.at(second)]]));
      return model.site(name, state, root);
    },
    bound: model.solids && !prop.soft && !prop.softSpan && !prop.tethers?.length
      ? prepareDriveBound(model.joints, model.affordances, model.solids, tracks) : () => null,
  } };
}
