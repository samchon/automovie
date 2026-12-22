import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionHumanDriveKey,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { bindSeparatingDrive } from "../human-dressing/bindSeparatingDrive";
import { bindFastenerDrive } from "../human-dressing/bindFastenerDrive";
import { bindWithdrawDrive } from "../hand-laws/bindWithdrawDrive";
import { bindGripMechanism } from "../human-hand/bindGripMechanism";
import { bindHeldDrive } from "../human-hand/bindHeldDrive";
import { bindToolDrive } from "../human-hand/bindToolDrive";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { projectDrivesInput } from "../performance/projectDrivesInput";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveModel } from "./IDriveModel";
import type { IDrivenProp } from "./IDrivenProp";
import type { IDrives } from "./IDrives";
import { bindDrivenProp } from "./bindDrivenProp";
import { prepareDriveModel } from "./prepareDriveModel";

interface IOperation {
  readonly minimumJerk?: true;
  readonly row: Reader.IAction;
  readonly part: Extract<IHumanAction.Part, { type: "drive" | "gripDrive" | "gripDriveTool" | "handDriveHeld" | "handFasten" | "handSeparatingZip" | "withdraw" | "custodyBend" }>;
  readonly path: IDriveInput["path"];
}

export function prepareDrives(
  snapshot: IPerformanceSnapshot,
  request: Pick<IAutoMovieCompilerRequest, "model"> | undefined,
  props: IRetainedProps,
): Result<IDrives & { pinches: ReadonlyMap<IHumanAction.Part, IHumanAction.Part[]> }, Finding, null> {
  return prepareDrives.fromSlice(projectDrivesInput(snapshot), request, props);
}

export namespace prepareDrives {
  export function fromSlice(
    { actions, selection, interval }: projectDrivesInput.ISlice,
    request: Pick<IAutoMovieCompilerRequest, "model"> | undefined,
    props: IRetainedProps,
  ): Result<IDrives & { pinches: ReadonlyMap<IHumanAction.Part, IHumanAction.Part[]> }, Finding, null> {
  const pinches = new Map<IHumanAction.Part, IHumanAction.Part[]>();
  const inputs: Map<string, IOperation[]> = new Map();
  for (const [index, { row, parts, score }] of actions.entries()) {
    if (score) {
      const byKey = new Map<string, IAutoMovieMotionHumanDriveKey[]>();
      for (const { index: i, drive, site, travel, down, lift } of score.contacts) {
        if (!drive) continue;
        const keys = byKey.get(site) ?? [];
        keys.push({ time: "attack" + (i + 1), travel: "rest" }, { time: "press" + (i + 1), travel });
        if (lift > down) keys.push({ time: "lift" + (i + 1), travel });
        keys.push({ time: "rest" + (i + 1), travel: "rest" });
        byKey.set(site, keys);
      }
      if (byKey.size) {
        const rows = inputs.get(score.prop) ?? [];
        for (const [articulation, keys] of byKey)
          rows.push({ row, minimumJerk: true, path: ["actions", index, "score", articulation],
            part: { type: "drive", props: { prop: score.prop, articulation, keys } } });
        inputs.set(score.prop, rows);
      }
    }
    for (const [i, part] of parts.entries()) {
      if (part.type !== "drive" && part.type !== "gripDrive" && part.type !== "gripDriveTool" &&
          part.type !== "handDriveHeld" && part.type !== "handFasten" && part.type !== "handSeparatingZip" &&
          part.type !== "withdraw" && part.type !== "custodyBend") continue;
      const prop = part.type === "handSeparatingZip" ? part.props.pull.pull[0].entity
        : part.type === "handFasten"
        ? (part.props.fastener.type === "zip" ? part.props.fastener.pull[0].entity : part.props.fastener.button.entity)
        : part.type === "gripDrive"
        ? (part.props.target.type === "site" ? part.props.target.entity : undefined)
        : part.type === "gripDriveTool" ? part.props.target.entity
        : part.type === "withdraw" ? part.props.from.prop : part.props.prop;
      if (prop === undefined) continue;
      const rows: IOperation[] = inputs.get(prop) ?? [];
      rows.push({ row, part, path: ["actions", index, "parts", i, "props"] });
      inputs.set(prop, rows);
    }
  }

  const errors: Finding[] = [];
  const drives: Map<string, IDrivenProp> = new Map();
  const radii: Map<string, Map<string, number>> = new Map();
  const opposites = new Map<string, Map<string, Frame>>();
  const models = new Map<string, IDriveModel>();
  for (const { id, travels } of props.declarations)
    if (travels && Object.keys(travels).length && !inputs.has(id)) inputs.set(id, []);
  for (const [id, operations] of inputs) {
    const prop = props.declarations.find((item) => item.id === id);
    const subject = prop?.subject;
    // A carrier without a model has no slider. It guides by the line that the performance has staged.
    if (prop && !subject && operations.length && operations.every(({ part }) => part.type === "withdraw")) continue;
    if (!prop || !subject || !request) {
      const first = operations[0];
      const path = first ? [...first.path, ...(first.part.type === "handSeparatingZip" ? ["pull", "pull", 0, "entity"]
        : first.part.type === "handFasten" ? ["fastener", "pull", 0, "entity"]
        : first.part.type === "gripDrive" || first.part.type === "gripDriveTool"
        ? ["target", "entity"] : first.part.type === "withdraw" ? ["from", "prop"] : ["prop"])]
        : ["props", id, "travels"];
      errors.push(...motionFailure("motion.drive", prop ? "service" : "reference", id,
        "a staged prop with an articulated model", "The drive has no bound model.", path).errors);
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
    const joints: Map<string, IDriveInput[]> = new Map();
    for (const { row, part, path, minimumJerk } of operations) {
      if (part.type === "custodyBend") {
        models.set(id, model.value);
        continue;
      }
      let articulation: string;
      let input: IDriveInput;
      if (part.type === "drive") {
        articulation = part.props.articulation;
        input = { row, path, keys: part.props.keys, minimumJerk };
      } else if (part.type === "handSeparatingZip") {
        const bound = bindSeparatingDrive(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        pinches.set(part, bound.value.map((stroke) => stroke.pinch));
        for (const stroke of bound.value) {
          const rows = joints.get(stroke.articulation) ?? [];
          rows.push(stroke.input);
          joints.set(stroke.articulation, rows);
        }
        continue;
      } else if (part.type === "handFasten") {
        const bound = bindFastenerDrive(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        ({ articulation, input } = bound.value);
        if (bound.value.opposite && part.props.fastener.type === "button") {
          const sites = opposites.get(id) ?? new Map<string, Frame>();
          sites.set(part.props.fastener.button.site, bound.value.opposite);
          opposites.set(id, sites);
        }
      } else if (part.type === "handDriveHeld") {
        const bound = bindHeldDrive(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        ({ articulation, input } = bound.value);
      } else if (part.type === "withdraw") {
        const bound = bindWithdrawDrive(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        if (!bound.value) continue;
        ({ articulation, input } = bound.value);
      } else if (part.type === "gripDriveTool") {
        const bound = bindToolDrive(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        ({ articulation, input } = bound.value);
      } else {
        const bound = bindGripMechanism(model.value, row, part.props, path);
        if (!bound.success) {
          errors.push(...bound.errors);
          continue;
        }
        ({ articulation, input } = bound.value);
        if (bound.value.crankRadius !== undefined) {
          const sites: Map<string, number> = radii.get(id) ?? new Map();
          sites.set(articulation, bound.value.crankRadius);
          radii.set(id, sites);
        }
      }
      const rows: IDriveInput[] = joints.get(articulation) ?? [];
      rows.push(input);
      joints.set(articulation, rows);
    }
    if (!joints.size && !prop.travels && !models.has(id)) continue;
    const driveStart = (input: IDriveInput): number => {
      const first = input.keys[0]?.time;
      if (first === undefined) return input.row.interval.start;
      let found: number | null | undefined;
      for (const { name, filmSecond } of input.row.instants) {
        if (name !== first) continue;
        found = found === undefined ? filmSecond : null;
      }
      return typeof found === "number" ? found : input.row.interval.start;
    };
    for (const rows of joints.values())
      rows.sort((a, b) => a.row.entry - b.row.entry || (a.row === b.row ? driveStart(a) - driveStart(b) : 0));
    const result: Result<IDrivenProp, Finding, null> = bindDrivenProp(prop, model.value, joints);
    if (result.success) drives.set(id, result.value);
    else errors.push(...result.errors);
  }
  if (errors.length) return { success: false, value: null, errors };
  const start = interval?.start ?? 0;
  const end = interval?.end ?? 0;
  const publish = (drives: ReadonlyMap<string, IDrivenProp>): IDrives => ({
    bending: {
      model: (id) => models.get(id),
      bent: (travels) => publish(new Map([...drives].map(([id, drive]) => {
        const turned = travels.get(id);
        return [id, turned ? drive.bent(turned) : drive];
      }))),
    },
    crankRadius: (id, site) => radii.get(id)?.get(site),
    opposite: (id, site) => opposites.get(id)?.get(site),
    has: (id) => drives.has(id),
    rests: (id, site, span) => interval !== undefined && span.start >= start && span.end <= end &&
      span.start <= span.end && !!drives.get(id)?.rests(site, span),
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
    bound(id, span) {
      if (interval === undefined || span.start < start || span.end > end || span.start > span.end) return null;
      return drives.get(id)?.bound(span) ?? null;
    },
  });
  return { success: true, value: { ...publish(drives), pinches } };
  }
}
