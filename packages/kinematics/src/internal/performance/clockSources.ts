import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionMateSocket,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { gripRegion } from "../human-bearing/gripRegion";
import { handSite } from "../human-goals/handSite";
import { interceptRequest } from "../human-intercept/interceptRequest";
import { mirrors } from "../human-mirror/mirrors";
import { reflectDeclaration } from "../human-mirror/reflectDeclaration";
import type { IAimedPoint } from "./IAimedPoint";
import type { ICallList } from "./ICallList";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { visitPhaseSizes } from "./visitPhaseSizes";
import { aimedSite } from "./aimedSite";
import { aimedFrames } from "./aimedFrames";
import { aimedPoint } from "./aimedPoint";
import { humanSite } from "./humanSite";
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
  const hinges = new Map<string, Set<string>>();
  const allSites = new Set<string>();
  const approaches = new Map<string, Set<Model.IHumanoidSite["site"]>>();
  const initial = new Map<string, Set<string | undefined>>();
  /** Performers whose entered skeleton is read without a site of its own. */
  const posed = new Set<string>();
  function needPose(who: string): void {
    if (!names.has(who)) names.set(who, new Set());
    posed.add(who);
  }
  /** Measure what the steps of a route read of a standing body. */
  function needStance(who: string): void {
    needPose(who);
    dimensionsOf(who)("footBreadth");
    for (const site of ["soleLeft", "soleRight", "heelLeft", "heelRight", "ballLeft", "ballRight", "toeLeft", "toeRight"] as const)
      needSocket(who, site);
  }
  function needPoint(point: IAimedPoint, performer: string): void {
    if (point.type === "prop") project({ entity: point.entity, site: point.site });
    else if (point.type === "own") needSocket(performer, point.site);
    else if (point.type === "composed") {
      for (const own of point.from) needPoint(own, performer);
      if (point.bodied) needPose(performer);
      for (const { person, name } of point.measures) {
        needPose(person ?? performer);
        dimensionsOf(person ?? performer)(name);
      }
    }
  }
  /** Read the two ends of a phase that takes its time from a measured reach. */
  function visitReach(length: Context.IData<IAutoMovieMotionHumanPhases.Length> | undefined, performer: string): void {
    if (!length || typeof length === "number") return;
    if (length.type === "sided") {
      visitReach(length.left, performer);
      visitReach(length.right, performer);
      return;
    }
    if (length.type === "longest") {
      for (const option of length.of) visitReach(option, performer);
      return;
    }
    if (length.type !== "aimed" && length.type !== "transport") return;
    const frames = aimedFrames(length);
    if (frames) {
      needPoint(frames.from, performer);
      needPoint(frames.to, performer);
      return;
    }
    const aim = aimedSite(length);
    if (!aim) return;
    needPoint(aim.point, performer);
    if (aim.socket === "leftHand" || aim.socket === "rightHand") needPose(performer);
    else needSocket(performer, aim.socket);
  }
  function needSocket(who: string, site: Model.IHumanoidSite["site"]): void {
    if (!names.has(who)) names.set(who, new Set());
    if (!approaches.has(who)) approaches.set(who, new Set());
    approaches.get(who)!.add(site);
  }
  function project({ entity, site }: { entity: string; site?: string }): void {
    if (!initial.has(entity)) initial.set(entity, new Set());
    initial.get(entity)!.add(site);
  }
  /** What a clock that finds a prop must read of the acts that move it. */
  const moved = new Map<string, (() => void)[]>();
  function moves(prop: string, read: () => void): void {
    const reads = moved.get(prop);
    if (reads) reads.push(read);
    else moved.set(prop, [read]);
  }
  function holds(prop: string, who: string, side: AutoMovieHumanSide, site: string | undefined): void {
    moves(prop, () => {
      needSocket(who, side === "left" ? "gripLeft" : "gripRight");
      if (site !== undefined) project({ entity: prop, site });
    });
  }
  function select(id: string, site?: string): void {
    const sites = stations.get(id) ?? new Set<string>();
    if (site !== undefined) sites.add(site);
    stations.set(id, sites);
  }
  function station(target?: Target, actor?: string, initialFrame: boolean = false): void {
    if (!target) return;
    if (target.type === "between") {
      station(target.a, actor, initialFrame);
      station(target.b, actor, initialFrame);
    }
    if (target.type === "kept") {
      station(target.of, actor, initialFrame);
      station(target.from, actor, initialFrame);
      station(target.to, actor, initialFrame);
    }
    if (target.type === "proportional") {
      station(target.toward, actor, initialFrame);
      for (const length of [target.x, target.y, target.z]) if (length) {
        station(length.from, actor, initialFrame);
        if (actor && length.shares)
          for (const name of Object.keys(length.shares) as (keyof typeof length.shares)[])
            if (length.shares[name]) dimensionsOf(length.person ?? actor)(name);
      }
    }
    if (target.type === "surfacePatch" && target.placement.type === "depth")
      station(target.placement.from, actor, initialFrame);
    if (target.type === "offset" || target.type === "extended" || target.type === "proportional" ||
        target.type === "surfacePatch")
      if ("type" in target.of) return station(target.of, actor, initialFrame);
    if ((target.type === "site" || target.type === "root") && target.entity) {
      const site: string | undefined = target.type === "site" ? target.site : undefined;
      select(target.entity, site);
      if (initialFrame) project({ entity: target.entity, site });
      if (site !== undefined && humanSite(site))
        needSocket(target.entity, site);
    }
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
  function visitRule(rule: Context.IData<IAutoMovieMotionHumanSideRule>, actor: string): void {
    if (rule.type === "toward") station(rule.target, actor, true);
    if (rule.type === "strain") {
      const { goal, leftTarget } = rule.goal;
      station(goal.target, actor, true);
      station(leftTarget, actor, true);
      if (goal.effector.type === "hand") {
        needSocket(actor, handSite("left", goal.effector.surface));
        needSocket(actor, handSite("right", goal.effector.surface));
      }
    }
    if ("otherwise" in rule && rule.otherwise) visitRule(rule.otherwise, actor);
  }
  function visitBinding(binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>, actor: string): void {
    if (!binding) return;
    for (const part of Object.values(binding.operands ?? {})) visit(actor, part);
    for (const group of Object.values(binding.groups ?? {})) for (const part of group) visit(actor, part);
    if (binding.sided) {
      visitRule(binding.sided.by, actor);
      visitBinding(binding.sided.left, actor);
      visitBinding(binding.sided.right, actor);
    }
    if (binding.against) {
      visitBinding(binding.against.match, actor);
      visitBinding(binding.against.otherwise, actor);
    }
    if (binding.instead) visitBinding(binding.instead.play, actor);
  }
  function visit(actor: string, part: IHumanAction.Part): void {
    if (part.type === "sided") {
      visitRule(part.by, actor);
      visit(actor, part.left);
      visit(actor, part.right);
      return;
    }
    if (part.type === "holdsProp" || part.type === "freeHand") {
      visit(actor, part.operation);
      if (part.type === "holdsProp" && part.otherwise) visit(actor, part.otherwise);
      return;
    }
    if (part.type === "gripOn" && part.props.take !== false && part.props.target.entity !== undefined)
      holds(part.props.target.entity, actor, part.props.side, part.props.target.type === "site" ? part.props.target.site : undefined);
    if (part.type === "custodyReceive" && part.props.prop !== undefined)
      holds(part.props.prop, actor, part.props.side, part.props.site);
    if (part.type === "custodyShare") for (const { subject, side, site } of part.props.holders)
      holds(part.props.prop, subject ?? actor, side, site);
    if (part.type === "custodyPlace") {
      const { prop, via, target } = part.props;
      const on: IAimedPoint | undefined = target.type === "rest" ? aimedPoint(target.on) : undefined;
      moves(prop, () => {
        project({ entity: prop, site: via });
        // A place on a body goes on with it and is not read.
        if (on?.type === "prop" || (on?.type === "composed" && !on.bodied)) needPoint(on, actor);
      });
    }
    const need = dimensionsOf(actor);
    if (part.type === "swim") need("stature");
    if (part.type === "scoot") for (const name of ["shank", "ankleHeight", "footBreadth"] as const) need(name);
    if (part.type === "tumble" && part.props.axis === "transverse") {
      tumblers.add(actor);
      travelers.add(actor);
      if (!names.has(actor)) names.set(actor, new Set());
    }
    if (part.type === "answerForce") {
      responses.add(actor);
      external ||= !part.props.push && !part.props.impulse;
      needPose(actor);
      need("footBreadth");
      for (const site of ["soleLeft", "soleRight", "heelLeft", "heelRight", "ballLeft", "ballRight", "toeLeft", "toeRight"] as const)
        needSocket(actor, site);
    }
    if (part.type === "bearPerson") {
      const { partners: { bearer, borne, second }, key, secondKey } = part.props;
      for (const person of [bearer, borne, second]) if (person !== undefined) {
        needPose(person);
        for (const name of ["thigh", "thighRadius", "hipHalfWidth", "chestBreadth", "chestDepth"] as const)
          dimensionsOf(person)(name);
      }
      for (const [person, seat] of [[bearer, key], [second, secondKey]] as const) {
        if (person === undefined || seat === undefined) continue;
        if (seat.on !== undefined) needSocket(person, seat.on);
        if (seat.rests !== undefined) needSocket(borne, seat.rests);
        if (seat.ground) for (const site of ["heelLeft", "heelRight"] as const) needSocket(borne, site);
        // Only a seat on locked hands takes its place from the regions over them.
        if (seat.rests === undefined) for (const hold of seat.holds) {
          const region = hold && gripRegion(hold.grips);
          if (region) needSocket(borne, region);
        }
      }
    }
    if (part.type === "meetingLink" && part.props.role === "follow") needStance(actor);
    if (part.type === "stepLocomote") {
      travelers.add(actor);
      needStance(actor);
      need("hipHeight");
      need("legLength");
      if (part.props.within) {
        need("stature");
        need("shoulderHalfWidth");
        need("upperArmRadius");
      }
    }
    if (part.type === "travel") {
      const { avoid, within, via, pass, between, facing } = part.props;
      travelers.add(actor);
      needStance(actor);
      if (avoid || within) {
        const others = avoid?.subjects === "all" ? list.performers : avoid?.subjects ?? [];
        for (const who of new Set([actor, ...others])) for (const name of ["shoulderHalfWidth", "upperArmRadius"] as const)
          dimensionsOf(who)(name);
        need("stature");
      }
      if (between) for (const name of ["shoulderHalfWidth", "upperArmRadius", "chestBreadth", "chestDepth"] as const) need(name);
      for (const frame of [...via ?? [], pass?.target, between?.first, between?.second, typeof facing === "object" && facing.type !== "yaw" && facing.type !== "toward"
        ? facing : undefined]) station(frame, actor, true);
      if (part.props.gap !== undefined) {
        needSocket(actor, "sternum");
        if (typeof part.props.gap.distance === "object") {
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
          if (humanSite(target.region))
            needSocket(target.subject, target.region);
          else if (!names.has(target.subject)) names.set(target.subject, new Set());
        }
      } else station(target, actor, true);
    }
    if (part.type === "gripDrive" && part.props.mechanism.type === "swing" && part.props.mechanism.load) {
      const { target } = part.props;
      if (target.type === "site" && target.entity) {
        const sites = hinges.get(target.entity) ?? new Set<string>();
        sites.add(target.site);
        hinges.set(target.entity, sites);
        project({ entity: target.entity, site: target.site });
      }
    }
    if (part.type === "stepClimb") {
      needStance(actor);
      if (part.props.on !== undefined) select(part.props.on);
    }
    if (part.type === "climb" && part.props.route.type === "ladder") {
      allSites.add(part.props.route.ladder);
      select(part.props.route.ladder);
      if (part.props.route.landing) select(part.props.route.landing.prop, part.props.route.landing.point);
      for (const name of [
        "stature", "hipHeight", "legLength", "shoulderHalfWidth", "shoulderHeight", "handBreadth",
        "upperArm", "forearm", "footLength", "footBreadth", "heel",
      ] as const) need(name);
    }
    if (part.type === "typing" && part.props.keyboard) {
      select(part.props.keyboard);
      need("hipHeight");
    }
    if (part.type === "pressSites" && part.props.arms !== "kept") {
      const target = part.props.contacts?.[0]?.target;
      if (target && "type" in target && target.type === "site" && target.entity) select(target.entity);
      need("hipHeight");
    }
    if (part.type === "stepOver") {
      select(part.props.obstacle, "edge");
      select(part.props.obstacle, "top");
      if (part.props.onto) select(part.props.onto.prop, part.props.onto.point);
      needStance(actor);
      for (const name of ["heel", "footLength", "hipHeight"] as const) need(name);
    }
    if (part.type === "flight" && (part.props.landing === "body" || part.props.landing === "hands")) {
      tumblers.add(actor);
      responses.add(actor);
      travelers.add(actor);
      if (!names.has(actor)) names.set(actor, new Set());
    }
    if (part.type === "swing") {
      // The entered hang is closed on its own bar before its swing is timed.
      drops.add(actor);
      responses.add(actor);
      needSocket(actor, "gripLeft");
      needSocket(actor, "gripRight");
      station(part.props.pivot, actor);
    }
    if (part.type === "flightFall") {
      drops.add(actor);
      if (part.props.drag || part.props.canopy) need("mass");
      station(part.props.land);
      const land = part.props.land;
      if (land && (land.type === "site" || land.type === "root") && land.entity)
        project({ entity: land.entity, site: land.type === "site" ? land.site : undefined });
    }
    if (part.type === "support" && !part.props.stances && part.props.keys?.length)
      for (const { kind, target, effector, end } of part.props.contacts ?? []) {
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
    if (land && (land.type === "site" || land.type === "root") && land.entity)
      project({ entity: land.entity, site: land.type === "site" ? land.site : undefined });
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
  for (const { action, performer, program } of list.calls) {
    for (const item of action.bindings) if (item.type === "movement") {
      let source = item.value;
      while (source.type === "vehicle" && source.guide.type === "leader") source = source.guide.leader;
      if (source.type === "legged" && source.table.scaling !== "absolute") {
        const { target, id, scope } = source.model;
        animals.set(preparePerformanceClock.key(source.model), { target, id, scope });
      }
    }
    for (const item of action.bindings) if (item.type === "human") {
      visitBinding(item.binding, performer);
    }
    for (const command of program.commands) if (command.type === "compose") {
      const item = action.bindings.find((row) => row.name === command.input);
      const binding = item?.type === "human" ? item.binding : undefined;
      visitLaw(command.law, binding, performer);
      // Which branch is mirrored is known only at entry, so both images are read.
      if (!mirrors(binding)) continue;
      const image = reflectDeclaration(command.law, binding, performer);
      visitBinding(image.binding, performer);
      visitLaw(image.law, image.binding, performer);
    }
  }
  function visitLaw(
    law: Context.IData<IAutoMovieMotionCompose["law"]>,
    binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
    performer: string,
  ): void {
    const { timing } = law;
    const sequence = timing.type === "sequence" ? timing.props : timing.type === "input"
      ? binding?.timing : timing.type === "agreed" ? timing.roles[timing.role]?.props : undefined;
    if (sequence) visitPhaseSizes(sequence, binding?.lengths, {
      need: dimensionsOf(performer), side: (rule) => visitRule(rule, performer),
    });
    if (sequence && timing.type !== "agreed") for (const { name, length } of sequence.phases)
      if (binding?.lengths?.[name] === undefined) visitReach(length, performer);
    for (const part of [law.base, ...law.parts, ...law.tail ?? []])
      if (part.type !== "input" && part.type !== "inputs") visit(performer, part);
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
  // A carrier, or a prop on which another is set down, joins the map while it is
  // read, so the walk covers the whole chain.
  for (const id of initial.keys()) {
    for (const read of moved.get(id) ?? []) read();
    const prop = root.child("props")?.named(id);
    const held = prop?.child("held")?.value;
    if (held) needSocket(held.subject, held.side === "left" ? "gripLeft" : "gripRight");
    const worn = prop?.child("worn")?.value;
    if (worn) needPose(worn.subject);
    const mounted = prop?.child("mounted")?.value;
    if (mounted) project({ entity: mounted.prop, site: mounted.point });
    const mate = prop?.child("mate")?.value;
    if (mate?.type === "socket") project({ entity: mate.carrier, site: mate.mouth });
  }
  // The seat, opening and slide of a sheath exist only while a blade is staged in it.
  const sheaths = new Map<string, { seat: IAutoMovieMotionMateSocket; blade: ReturnType<typeof model> }>();
  const rows = stations.size || initial.size ? root.child("props") : undefined;
  for (let i = 0; rows; ++i) {
    const row = rows.child(i);
    if (!row) break;
    const seat = row.child("mate")?.value;
    if (seat?.type !== "socket" || !(initial.has(seat.carrier) || stations.has(seat.carrier))) continue;
    const subject = row.child("subject")?.value;
    if (subject) sheaths.set(seat.carrier, { seat, blade: model(subject, { type: "prop", id: row.child("id")!.value }) });
  }
  const people = [...names].flatMap(([actor, dimensions]) => {
    const source = root.child("performers")!.named(actor)?.child("source")?.value;
    if (source?.type !== "spawn") return [];
    const subject = model(source.subject, { type: "performer", id: actor });
    return subject.target === "human" ? [{ actor, id: subject.id, scope: subject.scope, dimensions: [...dimensions],
      sockets: [...approaches.get(actor) ?? [], ...(travelers.has(actor) && landings.has(actor)
        ? ["soleLeft", "soleRight"] as const : [])],
      posed: posed.has(actor), tumble: tumblers.has(actor), response: responses.has(actor), bar: drops.has(actor) && grips.has(actor) }] : [];
  });
  const props = [...new Set([...stations.keys(), ...initial.keys()])].flatMap((id) => {
    const prop = root.child("props")?.named(id)?.value;
    if (prop) {
      if (prop.tracks?.length || prop.soft || prop.softSpan) return [];
      const targets = initial.get(id);
      if (!prop.fixed && !targets) return [];
      const sites = new Set(stations.get(id));
      if (prop.held) sites.add(prop.held.site);
      if (prop.worn?.anchor !== undefined) sites.add(prop.worn.anchor);
      for (const site of targets ?? []) if (site !== undefined) sites.add(site);
      const loadAll = allSites.has(id);
      return [{ id, frame: prop.frame, sites: [...sites], allSites: loadAll, fixed: !!prop.fixed, targets: [...targets ?? []],
        travels: prop.travels, hold: { held: prop.held, worn: prop.worn, mounted: prop.mounted, mate: prop.mate },
        sheath: sheaths.get(id),
        model: (sites.size || loadAll) && prop.subject ? model(prop.subject, { type: "prop", id }) : undefined }];
    }
    const targets = initial.get(id);
    if (!targets?.size) return [];
    const source = root.child("performers")?.named(id)?.child("source")?.value;
    if (source?.type !== "spawn") return [];
    const sites = new Set<string>();
    for (const site of targets) if (site !== undefined) sites.add(site);
    const subject = model(source.subject, { type: "performer", id });
    return [{ id, frame: source.frame, sites: [...sites], allSites: false, fixed: false, targets: [...targets],
      travels: undefined, hold: { held: undefined, worn: undefined, mounted: undefined, mate: undefined }, sheath: undefined,
      model: sites.size && (subject.target === "model" || subject.target === "supplied-model") ? subject : undefined }];
  });
  const catches = list.calls.flatMap((call) => {
    const request = interceptRequest(call, 0, context);
    return request.success && request.value ? [request.value] : [];
  });
  return { people, props, hinges: [...hinges].map(([id, sites]) => ({ id, sites: [...sites] })), catches, animals: [...animals], forces: external ? root.field("forces")?.value : undefined };
}
