import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerRequest,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveModel } from "./IDriveModel";
import type { IDrivenProp } from "./IDrivenProp";
import type { IDrives } from "./IDrives";
import { bindDrivenProp } from "./bindDrivenProp";
import { prepareDriveModel } from "./prepareDriveModel";

export function prepareDrives(
  { timing, selection }: IPerformanceSnapshot,
  request: Pick<IAutoMovieCompilerRequest, "model"> | undefined,
  props: IRetainedProps,
): Result<IDrives, Finding, null> {
  const inputs: Map<string, Map<string, IDriveInput[]>> = new Map();
  const actions: readonly IHumanAction[] = timing.humans ?? [];
  for (const [index, { row, parts }] of actions.entries()) {
    for (const [i, part] of parts.entries()) {
      if (part.type !== "drive") continue;
      const { prop, articulation, keys } = part.props;
      const joints: Map<string, IDriveInput[]> = inputs.get(prop) ?? new Map();
      const rows: IDriveInput[] = joints.get(articulation) ?? [];
      rows.push({ row, keys, path: ["actions", index, "parts", i, "props"] });
      joints.set(articulation, rows);
      inputs.set(prop, joints);
    }
  }

  const errors: Finding[] = [];
  const drives: Map<string, IDrivenProp> = new Map();
  for (const [id, joints] of inputs) {
    for (const rows of joints.values()) rows.sort((a, b) => a.row.entry - b.row.entry);
    const prop = props.declarations.find((item) => item.id === id);
    const subject = prop?.subject;
    if (!prop || !subject || !request) {
      const first: IDriveInput = joints.values().next().value![0]!;
      errors.push(...motionFailure("motion.drive", prop ? "service" : "reference", id,
        "a staged prop with an articulated model", "The drive has no bound model.", [...first.path, "prop"]).errors);
      continue;
    }
    const source: Model.ISource = subject.type === "reference"
      ? { target: subject.target, id: subject.id, scope: subject.scope }
      : { target: subject.type, id: subject.id, scope: [...(selection.scope ?? []),
        { type: "performance", id: selection.id }, { type: "prop", id }] };
    const model: Result<IDriveModel, Finding, null> = prepareDriveModel(request.model, source);
    if (!model.success) {
      errors.push(...model.errors);
      continue;
    }
    const result: Result<IDrivenProp, Finding, null> = bindDrivenProp(prop, model.value, joints);
    if (result.success) drives.set(id, result.value);
    else errors.push(...result.errors);
  }
  if (errors.length) return { success: false, value: null, errors };
  const { start, end } = timing.interval;
  return { success: true, value: {
    has: (id) => drives.has(id),
    station: (id, site) => drives.get(id)?.station(site),
    at(id, site, instant, root) {
      const drive: IDrivenProp | undefined = drives.get(id);
      const frame: Frame | undefined = root ?? drive?.frame;
      if (!drive || !frame) return undefined;
      return site === undefined ? structuredClone(frame) : drive.site(site, instant.filmSecond, frame);
    },
    pose(id, instant, root) {
      const drive: IDrivenProp | undefined = drives.get(id);
      const frame: Frame | undefined = root ?? drive?.frame;
      return drive && frame ? { root: structuredClone(frame), links: {}, travels: drive.travels(instant.filmSecond) }
        : undefined;
    },
    bound(id, interval) {
      if (!(interval.start >= start && interval.end <= end &&
          interval.start <= interval.end)) return null;
      return drives.get(id)?.bound(interval) ?? null;
    },
  } };
}
