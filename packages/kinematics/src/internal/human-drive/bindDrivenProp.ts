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
  const entries = new Map<string, number | undefined>(prop.travels ? Object.entries(prop.travels) : []);
  const ids: Set<string> = new Set([...entries.keys(), ...inputs.keys()]);
  const dependent = new Set(entries.size ? model.affordances.filter((item) => item.follows).map((item) => item.id) : []);
  for (const id of ids) {
    const rows = inputs.get(id) ?? [];
    const path: (string | number)[] = entries.has(id) ? ["props", prop.id, "travels", id]
      : [...rows[0]!.path, "articulation"];
    if (prop.tracks?.some((item) => item.articulation === id))
      errors.push(...motionFailure("motion.drive", "conflict", id, "one source of travel",
        "A prop track already controls this articulation.", path).errors);
    const joint: Model.IJoint | undefined = joints.get(id);
    if (joint?.axes.length !== 1) {
      errors.push(...motionFailure("motion.drive", joint ? "service" : "reference", id,
        "a single-axis articulation on " + prop.id, "This joint cannot take one travel coordinate.", path).errors);
      continue;
    }
    const axis: Model.IAxis = joint.axes[0]!;
    const initial = entries.get(id);
    if (entries.has(id)) {
      if (dependent.has(id)) errors.push(...motionFailure("motion.drive", "conflict", id,
        "an independent entry coordinate", "The transmission owns this link's travel.", path).errors);
      if (initial === undefined || !(Math.abs(initial) <= Number.MAX_VALUE &&
          (!axis.range || (initial >= axis.range[0] && initial <= axis.range[1])))) {
        errors.push(...motionFailure("motion.drive", "range", id,
          "an entry within the joint range", "The initial coordinate exceeds the available travel.", path).errors);
        continue;
      }
    }
    const track: Result<IDriveTrack, Finding, null> = prepareDriveTrack(rows, axis, initial);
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
  const driven: IDrivenProp = {
    rests(name, interval) {
      if (!fixed) return false;
      const site = model.affordances.find((item) => item.id === name);
      if (!site) return false;
      // Only a riding site can move with an articulation. A stationary
      // input set also leaves every coupled coordinate fixed.
      if (!site.rides) return true;
      for (const track of tracks.values()) if (track.speed(interval) !== 0) return false;
      return true;
    },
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
    bent(travels) {
      const at = (second: number): Record<string, number> => ({
        ...Object.fromEntries(Array.from(tracks, ([id, track]) => [id, track.at(second)])), ...travels(second),
      });
      return { ...driven,
        // A hand moves the prop, so no riding site rests and nothing bounds its speed ahead of the body.
        rests: (name, interval) => !model.affordances.some((item) => item.id === name && item.rides) && driven.rests(name, interval),
        station: () => undefined,
        bound: () => null,
        travels: at,
        site: (name, second, root) => model.site(name,
          Object.fromEntries(Object.entries(at(second)).map(([id, travel]): [string, number[]] => [id, [travel]])), root),
      };
    },
  };
  return { success: true, value: driven };
}
