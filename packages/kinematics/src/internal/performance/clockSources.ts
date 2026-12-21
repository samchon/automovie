import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { interceptRequest } from "../human-intercept/interceptRequest";
import type { ICallList } from "./ICallList";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { visitPhaseSizes } from "./visitPhaseSizes";
import { aimedSite } from "./aimedSite";
import { aimedFrames } from "./aimedFrames";
import { preparePerformanceClock } from "./preparePerformanceClock";

/** Select the model products that determine durations before placing any action. */
export function clockSources(context: Context, selection: IAutoMovieCompilerSelection<"performance">, list: ICallList) {
  const root = context.member("performance", selection.id, selection.scope)!;
  const names = new Map<string, Set<keyof IAutoMovieBodyMeasure>>();
  const animals = new Map<string, IAutoMovieCompilerSelection<"model" | "supplied-model">>();
  const drops = new Set<string>();
  const responses = new Set<string>();
  const tumblers = new Set<string>();
  let external = false;
  const grips = new Map<string, Set<Target>>();
  const landings = new Map<string, Set<Target>>();
  const travelers = new Set<string>();
  const stations = new Map<string, Set<string>>();
  const approaches = new Map<string, Set<Model.IHumanoidSite["site"]>>();
  const initial = new Map<string, Set<string | undefined>>();
  function needSocket(who: string, site: Model.IHumanoidSite["site"]): void {
    if (!names.has(who)) names.set(who, new Set());
    if (!approaches.has(who)) approaches.set(who, new Set());
    approaches.get(who)!.add(site);
  }
  function project({ entity, site }: { entity: string; site?: string }): void {
    if (!initial.has(entity)) initial.set(entity, new Set());
    initial.get(entity)!.add(site);
  }
  function select(id: string, site?: string): void {
    const sites = stations.get(id) ?? new Set<string>();
    if (site !== undefined) sites.add(site);
    stations.set(id, sites);
  }
  function station(target?: Target, actor?: string): void {
    if (!target) return;
    if (target.type === "proportional") {
      station(target.toward, actor);
      for (const length of [target.x, target.y, target.z]) if (length) {
        station(length.from, actor);
        if (actor && length.shares)
          for (const name of Object.keys(length.shares) as (keyof typeof length.shares)[])
            if (length.shares[name]) dimensionsOf(length.person ?? actor)(name);
      }
    }
    if (target.type === "surfacePatch" && target.placement.type === "depth")
      station(target.placement.from, actor);
    if (target.type === "offset" || target.type === "extended" || target.type === "proportional" ||
        target.type === "surfacePatch")
      if ("type" in target.of) return station(target.of, actor);
    if ((target.type === "site" || target.type === "root") && target.entity)
      select(target.entity, target.type === "site" ? target.site : undefined);
  }
  function dimensionsOf(actor: string) {
    return (name: keyof IAutoMovieBodyMeasure | "legLength") => {
      const selected = names.get(actor) ?? new Set<keyof IAutoMovieBodyMeasure>();
      if (name === "legLength") {
        selected.add("thigh");
        selected.add("shank");
      } else selected.add(name);
      names.set(actor, selected);
    };
  }
  function visit(actor: string, part: IHumanAction.Part): void {
    const need = dimensionsOf(actor);
    if (part.type === "tumble" && part.props.axis === "transverse") {
      tumblers.add(actor);
      travelers.add(actor);
      if (!names.has(actor)) names.set(actor, new Set());
    }
    if (part.type === "answerForce") {
      responses.add(actor);
      external ||= !part.props.push && !part.props.impulse;
      for (const name of ["stature", "footLength", "heel", "footBreadth"] as const) need(name);
    }
    if (part.type === "stepLocomote") {
      travelers.add(actor);
      need("hipHeight");
      need("legLength");
      if (part.props.within) {
        need("stature");
        need("shoulderHalfWidth");
        need("upperArmRadius");
      }
    }
    if (part.type === "travel") {
      travelers.add(actor);
      if (!part.props.steps) {
        need("hipHeight");
        need("legLength");
      }
      if (part.props.gap !== undefined) {
        needSocket(actor, "sternum");
        if (part.props.gap.distance === "handing") {
          need("upperArm");
          need("forearm");
        }
      }
      const target = part.props.target;
      if ("kind" in target) {
        if (target.kind === "point" && target.frame === "stature") need("stature");
        else if (target.kind === "prop") {
          select(target.subject, target.point);
          project({ entity: target.subject, site: target.point });
        } else if (target.kind === "person") {
          if (Object.hasOwn(K.HUMANOID_SURFACE_REGION_TABLE, target.region))
            needSocket(target.subject, target.region);
          else if (!names.has(target.subject)) names.set(target.subject, new Set());
        }
      } else if ((target.type === "site" || target.type === "root") && target.entity) {
        station(target, actor);
        project({ entity: target.entity, site: target.type === "site" ? target.site : undefined });
      }
    }
    if (part.type === "stepClimb") {
      need("heel");
      need("footLength");
    }
    if (part.type === "typing" && part.props.keyboard) {
      select(part.props.keyboard);
      need("hipHeight");
    }
    if (part.type === "stepOver") {
      select(part.props.obstacle, "edge");
      select(part.props.obstacle, "top");
      for (const name of ["heel", "footLength", "hipHeight", "legLength"] as const) need(name);
    }
    if (part.type === "flight" && part.props.landing === "body") {
      tumblers.add(actor);
      responses.add(actor);
      travelers.add(actor);
      if (!names.has(actor)) names.set(actor, new Set());
    }
    if (part.type === "flightFall") {
      drops.add(actor);
      station(part.props.land);
    }
    if (part.type === "support" && !part.props.stances && part.props.keys?.length)
      for (const { kind, target, effector, end } of part.props.contacts) {
        if (effector.type === "foot" && (!end || end === "end") &&
            target && !("kind" in target) && target.type !== "seat") {
          const targets = landings.get(actor) ?? new Set<Target>();
          targets.add(target);
          landings.set(actor, targets);
        }
        if (kind !== "grip" || !target || "kind" in target || target.type === "seat") continue;
        const targets = grips.get(actor) ?? new Set<Target>();
        targets.add(target);
        grips.set(actor, targets);
      }
    if (part.type !== "flight") return;
    const { launch, land, point } = part.props;
    station(land);
    station(point);
    if (!launch || !("type" in launch) || launch.type !== "course") return;
    if (launch.start !== "support") station(launch.start);
    station(launch.end);
    if (typeof launch.duration === "object") need(launch.duration.by);
    if (typeof launch.apex === "object") {
      if (launch.apex.type === "leg-length") need("legLength");
      else if (launch.apex.hipHeight) need("hipHeight");
    }
  }
  for (const { action, performer, program, ordinal } of list.calls) {
    for (const item of action.bindings) if (item.type === "movement") {
      let source = item.value;
      while (source.type === "vehicle" && source.guide.type === "leader") source = source.guide.leader;
      if (source.type === "legged" && source.table.scaling !== "absolute") {
        const { target, id, scope } = source.model;
        animals.set(preparePerformanceClock.key(source.model), { target, id, scope });
      }
    }
    for (const item of action.bindings) if (item.type === "human") {
      for (const part of Object.values(item.binding?.operands ?? {})) if (part) visit(performer, part);
      for (const group of Object.values(item.binding?.groups ?? {})) for (const part of group ?? []) visit(performer, part);
    }
    for (const command of program.commands) if (command.type === "compose") {
      const item = action.bindings.find((row) => row.name === command.input);
      const binding = item?.type === "human" ? item.binding : undefined;
      const { timing } = command.law;
      const sequence = timing.type === "sequence" ? timing.props : timing.type === "input"
        ? binding?.timing : timing.type === "agreed" ? timing.roles[timing.role]?.props : undefined;
      if (sequence) visitPhaseSizes(sequence, binding?.lengths, dimensionsOf(performer));
      if (sequence && (ordinal === 0 || (ordinal === 1 && list.performers.length === 1)) &&
          timing.type !== "agreed") for (const { name, length } of sequence.phases) {
        if (typeof length === "number" || binding?.lengths?.[name] !== undefined ||
            (length.type !== "aimed" && !(length.type === "transport" && length.pace))) continue;
        const frames = aimedFrames(length);
        if (frames) {
          project(frames.from);
          project(frames.to);
          continue;
        }
        const aim = aimedSite(length);
        if (!aim) continue;
        if (!names.has(performer)) names.set(performer, new Set());
        if (!approaches.has(performer)) approaches.set(performer, new Set());
        approaches.get(performer)!.add(aim.socket);
        project(aim);
      }
      for (const part of [command.law.base, ...command.law.parts, ...command.law.tail ?? []])
        if (part.type !== "input" && part.type !== "inputs") visit(performer, part);
    }
  }
  const scope: IAutoMovieCompilerOwner[] = [...selection.scope ?? [], { type: "performance", id: selection.id }];
  function model(subject: NonNullable<IPerformanceSnapshot["props"][number]["subject"]>, owner: IAutoMovieCompilerOwner) {
    const path = [...scope, owner];
    if (subject.type !== "reference") return { target: subject.type, id: subject.id, scope: path };
    if (!subject.scope) while (path.length && !context.member(subject.target, subject.id, path)) path.pop();
    return { target: subject.target, id: subject.id, scope: subject.scope ?? path };
  }
  for (const actor of drops) {
    const targets = grips.get(actor);
    if (!targets) continue;
    if (!names.has(actor)) names.set(actor, new Set());
    for (const target of targets) station(target);
  }
  for (const actor of travelers) {
    const targets = landings.get(actor);
    if (!targets) continue;
    for (const target of targets) station(target, actor);
    if (!names.has(actor)) names.set(actor, new Set());
  }
  const people = [...names].flatMap(([actor, dimensions]) => {
    const source = root.child("performers")!.named(actor)?.child("source")?.value;
    if (source?.type !== "spawn") return [];
    const subject = model(source.subject, { type: "performer", id: actor });
    return subject.target === "human" ? [{ actor, id: subject.id, scope: subject.scope, dimensions: [...dimensions],
      sockets: [...approaches.get(actor) ?? [], ...(travelers.has(actor) && landings.has(actor)
        ? ["soleLeft", "soleRight"] as const : [])],
      tumble: tumblers.has(actor), response: responses.has(actor), bar: drops.has(actor) && grips.has(actor) }] : [];
  });
  const props = [...new Set([...stations.keys(), ...initial.keys()])].flatMap((id) => {
    const prop = root.child("props")?.named(id)?.value;
    if (!prop || prop.tracks?.length || prop.soft || prop.softSpan || prop.travels) return [];
    const targets = prop.held ? undefined : initial.get(id);
    if (!prop.fixed && !targets) return [];
    const sites = new Set(stations.get(id));
    for (const site of targets ?? []) if (site !== undefined) sites.add(site);
    return [{ id, frame: prop.frame, sites: [...sites], fixed: !!prop.fixed, targets: [...targets ?? []],
      model: sites.size && prop.subject ? model(prop.subject, { type: "prop", id }) : undefined }];
  });
  const catches = list.calls.flatMap((call) => {
    const request = interceptRequest(call, 0, context);
    return request.success && request.value ? [request.value] : [];
  });
  return { people, props, catches, animals: [...animals], forces: external ? root.field("forces")?.value : undefined };
}
