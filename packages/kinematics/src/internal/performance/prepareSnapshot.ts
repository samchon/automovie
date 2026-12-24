import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { frameDemands } from "../human-action/frameDemands";
import { separateFaces } from "../human-face/separateFaces";
import type { ILedGaze } from "../human-layers/ILedGaze";
import { findLedGaze } from "../human-layers/findLedGaze";
import { prepareLayerSpans } from "../human-layers/prepareLayerSpans";
import { checkCarrier } from "../human-ride/checkCarrier";
import { motionFailure } from "../motion/motionFailure";
import { softBindingOwner } from "../playback/softBindingOwner";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { coupledRelease } from "./coupledRelease";
import { launchProps } from "./launchProps";
import { readTiming } from "./readTiming";
import type { registerPhaseClock } from "./registerPhaseClock";
import { scheduleGazes } from "./scheduleGazes";

export function prepareSnapshot(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  facts?: IClockFacts,
  list?: ICallList,
  releaseOnly: boolean = false,
  onlyPerformers?: readonly string[],
): IAutoMovieResult<IPerformanceSnapshot, Registry.IRelative<string>, null> {
  const timing: ReturnType<typeof readTiming> = readTiming(
    context,
    selection,
    clock,
    facts,
    list,
  );
  if (!timing.success) return { ...timing, value: null };
  const root: Context.IMember<Performance> = context.member(
    "performance",
    selection.id,
    selection.scope,
  )!;
  const rows: Context.IProjection<Performance["performers"]> = root.child(
    "performers",
  )!;
  const performers: IPerformanceSnapshot["performers"][number][] = [];
  function subjectAt<T extends NonNullable<IPerformanceSnapshot["props"][number]["subject"]>>(
    subject: T, type: "prop" | "performer", id: string,
  ): T {
    if (subject.type !== "reference" || subject.scope !== undefined)
      return subject;
    const path: IAutoMovieCompilerOwner[] = [
      ...(selection.scope ?? []),
      { type: "performance", id: selection.id },
      { type, id },
    ];
    while (path.length && !context.member(subject.target, subject.id, path))
      path.pop();
    return { ...subject, scope: path };
  }
  const ids: readonly string[] = onlyPerformers ?? timing.value.performers;
  const dependencies = new Set(ids);
  const gazes = scheduleGazes(
    releaseOnly ? [] : (root.field("gazes")?.value ?? []),
    timing.value.interval,
    timing.value.humans ?? [],
    (id) => rows.named(id)?.child("seed")?.value,
  );
  if (!gazes.success) return gazes;
  for (const { subject, dwells } of gazes.value) {
    dependencies.add(subject);
    for (const { target } of dwells)
      if (target.kind === "person") dependencies.add(target.subject);
  }
  const round = new Set<string>();
  const targets = new Set<string>();
  // All source calls are already selected in a prefix. Walk their frames
  // before observing prop models so an unrelated asset cannot clock a catch.
  const prefix = releaseOnly
    ? frameDemands(
        timing.value.humans ?? [],
        dependencies,
        timing.value.performers,
        round,
        targets,
      )
    : undefined;
  function declarations(): IPerformanceSnapshot["props"] {
    if (!releaseOnly) return root.field("props")?.value ?? [];
    for (const id of round) targets.add(id);
    const propRows = root.child("props");
    return launchProps(new Set(ids), targets, (index) => {
      const row = propRows?.child(index);
      return row && {
        id: row.child("id")!.value, holder: row.child("held")?.child("subject")?.value,
        get value() { return row.value; },
      };
    });
  }
  const props = declarations().map(
    (prop): IPerformanceSnapshot["props"][number] => {
      const row = prop.subject
        ? { ...prop, subject: subjectAt(prop.subject, "prop", prop.id) }
        : prop;
      const { soft } = row;
      if (soft?.type !== "clothFollow" || soft.cloth.type !== "layer")
        return row;
      const dressing = subjectAt(soft.cloth.dressing, "prop", row.id);
      return { ...row, soft: { ...soft, cloth: { ...soft.cloth, dressing } } };
    },
  );
  const propIds = new Set<string>();
  for (let i = 0; i < props.length; ++i) propIds.add(props[i]!.id);
  let launches = false;
  for (const { row, parts } of timing.value.humans ??
    []) for (
    let index = 0;
    index < parts.length;
    ++index
  ) {
    const part = parts[index]!;
    const prop = part.type === "moveHeld" ? part.held.prop
      : part.type === "intercept" || part.type === "custodyShare" || part.type === "custodyMove" || part.type === "custodyPlace" ||
        part.type === "custodyCradle" || part.type === "custodyStrike" || part.type === "custodyCarry" ||
        part.type === "custodyLoose" || part.type === "custodyLaunch" ? part.props.prop : undefined;
    if (prop !== undefined && !propIds.has(prop)) return motionFailure("motion.custody", "reference", prop,
      "a declared prop", "The action refers to a missing prop.",
      ["performers", row.performer, "actions", row.action, "parts", index, part.type === "moveHeld" ? "held" : "props", "prop"]);
    if (part.type === "intercept") {
      dependencies.add(part.props.against.performer);
      dependencies.add(row.performer);
    }
    if (part.type === "custodyStrike") {
      const time = row.instants.find(
        (item) => item.name === part.props.time,
      )?.filmSecond;
      if (
        time !== undefined &&
        (time > row.interval.end ||
        time === timing.value.interval.end)
      )
        continue;
      launches = true;
      if (part.props.contact === "sphere") round.add(part.props.prop);
    }
    if (part.type === "custodyLoose") launches = true;
    if (part.type === "custodyLaunch" && part.props.swing && part.props.prop)
      round.add(part.props.prop);
    if (
      part.type === "custodyLaunch" &&
      (part.props.prop ||
      part.props.holding ||
      part.props.aim.type === "inherit")
    )
      launches = true;
    if (part.type === "drive" || part.type === "gripDrive" || part.type === "gripDriveTool" ||
        part.type === "handDriveHeld" || part.type === "gripOn" || part.type.startsWith("custody") ||
        part.type === "moveHeld")
      dependencies.add(row.performer);
  }
  const domainActors = new Set<string>();
  const clothed = new Set<string>();
  if (releaseOnly && (props.some((prop) => prop.soft || (prop.held && !ids.includes(prop.held.subject)) ||
      (prop.worn && !ids.includes(prop.worn.subject)) || (prop.mate && prop.mate.type !== "socket" && !ids.includes(prop.mate.wearer))) ||
      coupledRelease(root, dependencies, propIds)))
    return motionFailure("motion.intercept", "service", selection.id, "an independent kinematic release",
      "The release depends on a coupled trajectory or a physical solve.");
  const simulations = releaseOnly
    ? []
    : (root.field("simulations")?.value ?? []);
  let forces: IPerformanceSnapshot["forces"] = [];
  if (!releaseOnly) {
    const rawForces = root.field("forces")?.value;
    if (rawForces?.length) {
      const answered = new Set<number | undefined>();
      for (const item of timing.value.humans ?? []) {
        if (item.force?.external !== undefined)
          answered.add(item.force.external);
      }
      if (answered.size) {
        const filtered: IPerformanceSnapshot["forces"][number][] = [];
        for (let i = 0; i < rawForces.length; ++i) {
          if (!answered.has(i)) filtered.push(rawForces[i]!);
        }
        forces = filtered;
      } else {
        forces = rawForces;
      }
    }
  }
  for (const window of simulations)
    if (window.kind !== "kinematic")
      for (const subject of Object.keys(window.subjects))
        domainActors.add(subject);
  for (const force of forces) domainActors.add(force.subject);
  for (const { soft } of props) {
    if (!soft) continue;
    if (soft.type === "clothFollow") domainActors.add(soft.wearer);
    if (soft.type === "clothFollow" && soft.cloth.type === "layer")
      clothed.add(soft.wearer);
    const domain = soft.type === "clothFollow" ? soft.cloth : soft;
    if (domain.type === "lattice" && domain.skin)
      domainActors.add(domain.skin.actor);
    for (
      const { binding } of
      ("anchors" in domain ? domain.anchors : undefined) ??
      []
    ) {
      if (!binding) continue;
      const owner: string = softBindingOwner(binding);
      if (binding.kind === "actor-bone") domainActors.add(owner);
      else if (!propIds.has(owner)) dependencies.add(owner);
    }
    for (const collider of domain.colliders ?? [])
      if (collider.kind === "body-capsule") domainActors.add(collider.actor);
  }
  for (const id of domainActors) dependencies.add(id);
  const groupContacts = releaseOnly
    ? []
    : (root.field("groupContacts")?.value ?? []);
  for (const group of groupContacts)
    for (const member of group.members) dependencies.add(member);
  for (const { held, worn, mate } of props) {
    if (held) dependencies.add(held.subject);
    if (worn) dependencies.add(worn.subject);
    if (mate && mate.type !== "socket") dependencies.add(mate.wearer);
  }
  const measures = prefix ??
    frameDemands(timing.value.humans ?? [], dependencies, timing.value.performers, round);
  for (const { subject, dwells } of gazes.value)
    if (
      dwells.some(({ target }) => target.kind === "point" && target.frame === "stature")
    ) {
      const names = measures.get(subject) ??
        new Set<keyof IAutoMovieBodyMeasure>();
      names.add("stature");
      measures.set(subject, names);
    }
  const cast: separateFaces.IPerformer[] = [];
  const additions: Map<string, IPerformanceSnapshot.IAdditions> = new Map();
  const watched: Set<string> = new Set();
  if (!releaseOnly) for (const id of dependencies) {
    const row = rows.named(id);
    if (!row) continue;
    const layers = prepareLayerSpans(
      id,
      row.child("layers")?.value ?? [],
      timing.value,
    );
    if (!layers.success) return layers;
    const seed: number | string | undefined = row.child("seed")?.value;
    const led: readonly ILedGaze[] = findLedGaze(
      id,
      timing.value.performers,
      timing.value.humans ?? [],
      gazes.value,
    );
    const mood: IPerformanceSnapshot.IAdditions["mood"] = row.child("profile")?.child("style")?.child(
      "mood",
    )?.value;
    cast.push({
      id,
      seed,
      mix: row.child("face")?.value,
      mood,
      layers: layers.value,
      led,
    });
    if (
      layers.value.some(({ layer }) => layer.type === "eyes" && layer.fixationScan === "faceTriangle")
    )
      for (const { watched: other } of led)
        if (other !== undefined) watched.add(other);
    if (mood || layers.value.length) additions.set(id, { seed, mood, layers: layers.value,
      lines: timing.value.speech?.filter((line) => line.performer === id), led });
  }
  const { bodies, faces } = separateFaces(
    timing.value.humans?.filter(({ row }) => dependencies.has(row.performer)) ?? [],
    cast,
    timing.value.interval,
    timing.value.speech,
  );
  const humans = timing.value.humans && bodies;
  for (const action of humans ?? []) for (const part of action.parts) {
    if (part.type === "flight" && part.props.lift) {
      const id = action.row.performer;
      const names = measures.get(id) ?? new Set<keyof IAutoMovieBodyMeasure>();
      names.add("hipHeight");
      measures.set(id, names);
    }
    if (!releaseOnly && (part.type === "ride" || part.type === "glide" || part.type === "board" ||
        (part.type === "stand" && part.props.on !== undefined))) {
      const failure = checkCarrier(
        timing.value,
        propIds,
        dependencies,
        action,
        part,
      );
      if (failure) return failure;
    }
  }
  for (const id of dependencies) {
    const row: Context.IProjection<Performance.IPerformer> | undefined = rows.named(
      id,
    );
    if (!row) return motionFailure("motion.prepare", "reference", id, "a declared performer",
      "A requested performer is absent.");
    const source = row.child("source")!.value;
    performers.push({
      id,
      source: source.type === "spawn"
        ? { ...source, subject: subjectAt(source.subject, "performer", id) }
        : source,
      pose: row.child("pose")?.value,
      seed: row.child("seed")?.value,
      profile: measures.get(id)?.has("shoulderHalfWidth")
        ? row.child("profile")?.value
        : undefined,
      measures: measures.has(id) ? [...measures.get(id)!] : undefined,
      skins: undefined,
      ...(faces.some((face) => face.performer === id) && { shown: true as const }),
      ...(watched.has(id) && { watched: true as const }),
      ...(clothed.has(id) && { clothed: true as const }),
    });
  }
  return {
    success: true,
    value: {
      selection,
      releaseOnly,
      timing: { ...timing.value, humans },
      performers,
      ...(gazes.value.length && { gazes: gazes.value }),
      ...(faces.length && { faces }),
      ...(additions.size && { additions }),
      environment: (!releaseOnly && launches) || performers.some((row) => row.source.type === "placement")
        ? root.field("environment")?.value
        : undefined,
      simulations,
      domainActors: [...domainActors],
      props,
      groupContacts,
      round: [...round],
      forces,
    },
  };
}
