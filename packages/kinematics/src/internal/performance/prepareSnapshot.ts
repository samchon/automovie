import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { frameDemands } from "../human-action/frameDemands";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { registerPhaseClock } from "./registerPhaseClock";
import { readTiming } from "./readTiming";

export function prepareSnapshot(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  demand: Reader.IRequest,
  facts?: IClockFacts,
  list?: ICallList,
): IAutoMovieResult<IPerformanceSnapshot, Registry.IRelative<string>, null> {
  const timing: ReturnType<typeof readTiming> = readTiming(context, selection, clock, facts, list);
  if (!timing.success) return { ...timing, value: null };
  const root: Context.IMember<Performance> = context.member("performance", selection.id, selection.scope)!;
  const rows: Context.IProjection<Performance["performers"]> = root.child("performers")!;
  const performers: IPerformanceSnapshot["performers"][number][] = [];
  function subjectAt(subject: NonNullable<IPerformanceSnapshot["props"][number]["subject"]>,
    type: "prop" | "performer", id: string): typeof subject {
    if (subject.type !== "reference" || subject.scope !== undefined) return subject;
    const path: IAutoMovieCompilerOwner[] = [...(selection.scope ?? []),
      { type: "performance", id: selection.id }, { type, id }];
    while (path.length && !context.member(subject.target, subject.id, path)) path.pop();
    return { ...subject, scope: path };
  }
  const ids: readonly string[] = demand.performers ?? timing.value.performers;
  const props = (root.field("props")?.value ?? []).map((prop) => prop.subject
    ? { ...prop, subject: subjectAt(prop.subject, "prop", prop.id) } : prop);
  const dependencies = new Set(ids);
  const propIds = new Set(props.map((row) => row.id));
  const round = new Set<string>();
  let launches = false;
  for (const { row, parts } of timing.value.humans ?? []) for (const part of parts) {
    const prop = part.type === "moveHeld" ? part.held.prop
      : part.type === "custodyShare" || part.type === "custodyMove" || part.type === "custodyPlace" ||
        part.type === "custodyCradle" || part.type === "custodyStrike" || part.type === "custodyCarry" || part.type === "custodyLaunch" ? part.props.prop : undefined;
    if (prop !== undefined && !propIds.has(prop)) return motionFailure("motion.custody", "reference", prop,
      "a declared prop", "The action refers to a missing prop.", ["performers", row.performer, "actions", row.action]);
    if (part.type === "custodyStrike") {
      const time = row.instants.find((item) => item.name === part.props.time)?.filmSecond;
      if (time !== undefined && (time > row.interval.end || time === timing.value.interval.end)) continue;
      launches = true;
      if (part.props.contact === "sphere") round.add(part.props.prop);
    }
    if (part.type === "custodyLaunch" && part.props.swing && part.props.prop) round.add(part.props.prop);
    if (part.type === "custodyLaunch" && (part.props.prop || part.props.holding || part.props.aim.type === "inherit"))
      launches = true;
    if (part.type === "drive" || part.type === "gripDrive" || part.type === "gripOn" || part.type.startsWith("custody") || part.type === "moveHeld")
      dependencies.add(row.performer);
  }
  const domainActors = new Set<string>();
  const simulations = root.field("simulations")?.value ?? [];
  const forces = root.field("forces")?.value ?? [];
  for (const window of simulations)
    if (window.kind !== "kinematic")
      for (const subject of Object.keys(window.subjects)) domainActors.add(subject);
  for (const force of forces) domainActors.add(force.subject);
  for (const { soft } of props) {
    if (!soft) continue;
    if (soft.type === "clothFollow") domainActors.add(soft.wearer);
    const domain = soft.type === "clothFollow" ? soft.cloth : soft;
    if (domain.type !== "indexed-cloth" && domain.type !== "lattice") continue;
    if (domain.type === "lattice" && domain.skin) domainActors.add(domain.skin.actor);
    for (const { binding } of domain.anchors) {
      if (!binding) continue;
      if (binding.kind !== "node") domainActors.add(binding.actor);
      else if (!props.some((prop) => prop.id === binding.node)) dependencies.add(binding.node);
    }
    for (const collider of domain.colliders)
      if (collider.kind === "body-capsule") domainActors.add(collider.actor);
  }
  for (const id of domainActors) dependencies.add(id);
  const groupContacts = root.field("groupContacts")?.value ?? [];
  for (const group of groupContacts)
    for (const member of group.members) dependencies.add(member);
  for (const { held, worn, mate } of props) {
    if (held) dependencies.add(held.subject);
    if (worn) dependencies.add(worn.subject);
    if (mate && mate.type !== "socket") dependencies.add(mate.wearer);
  }
  const measures = frameDemands(timing.value.humans ?? [], dependencies, timing.value.performers, round);
  for (const { subject, names } of demand.measures ?? [])
    measures.set(subject, new Set([...(measures.get(subject) ?? []), ...names]));
  for (const { row, parts } of timing.value.humans ?? [])
    if (parts.some((part) => part.type === "flight" && part.props.lift))
      measures.set(row.performer, new Set([...(measures.get(row.performer) ?? []), "hipHeight"]));
  for (const id of dependencies) {
    const row: Context.IProjection<Performance.IPerformer> | undefined = rows.named(id);
    if (!row) return motionFailure("motion.prepare", "reference", id, "a declared performer",
      "A requested performer is absent.");
    const source = row.child("source")!.value;
    performers.push({
      id, source: source.type === "spawn" ? { ...source, subject: subjectAt(source.subject, "performer", id) } : source,
      pose: row.child("pose")?.value,
      measures: measures.has(id) ? [...measures.get(id)!] : undefined,
      skins: demand.display?.includes(id) ? row.child("skins")?.value : undefined,
    });
  }
  for (const id of [...(demand.display ?? []), ...(demand.shapes ?? []), ...(demand.mass ?? []), ...(demand.keypoints ?? []), ...(demand.polygon ?? []),
    ...(demand.measures ?? []).map((measure) => measure.subject), ...(demand.frames ?? []).map((frame) => frame.performer)])
    if (!ids.includes(id)) return motionFailure("motion.prepare", "reference", id,
      "a selected performer", "The requested projection belongs to another performer.");
  return { success: true, value: {
    selection, timing: { ...timing.value,
      humans: timing.value.humans?.filter(({ row }) => dependencies.has(row.performer)) }, performers,
    environment: launches || performers.some((row) => row.source.type === "placement") ? root.field("environment")?.value : undefined,
    simulations, domainActors: [...domainActors],
    props, groupContacts, round: [...round],
    forces,
  } };
}
