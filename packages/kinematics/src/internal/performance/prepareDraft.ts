import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { ICustodyPlan } from "../human-custody/ICustodyPlan";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IInterceptPlan } from "../human-intercept/IInterceptPlan";
import { moveMeetings } from "../human-intercept/moveMeetings";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { cloneSubjectSample } from "./cloneSubjectSample";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { prepareActorReads } from "./prepareActorReads";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropFracture } from "./preparePropFracture";
import { publishShape } from "./publishShape";
import type { IRetainedProps } from "./retainedProps";
import { projectPolygon, type Rigs } from "./retainedRigs";

/**
 * Prepare the readers of a performance whose goals are still being bound.
 *
 * Every law reads the performers and the props through one of them. Each is made
 * for one state of the goals and keeps it, so a law that was bound early never
 * reads what a later one changed.
 *
 * @param props.material The props as the hands bend them.
 */
export function prepareDraft(props: {
  readonly snapshot: IPerformanceSnapshot;
  readonly demand: Reader.IRequest;
  readonly binding: IKinematicBinding;
  readonly reads: prepareActorReads.IReads;
  readonly faces: ReadonlyMap<string, (second: number) => Omit<IAutoMovieMotionSample, "pose">>;
  readonly held: ICustodyPlan;
  readonly material: IRetainedProps;
  readonly footfalls: readonly Reader.IFootfall[];
}): prepareDraft.IDraft {
  const { snapshot, demand, binding, reads, faces, held, material, footfalls } = props;
  const { plans, rigs, pending, groups, simulations, recording, domains, request } = binding;
  const { timing } = snapshot;
  const { byId } = reads;
  const terminal = timing.interval.end;
  const domainActors = new Set(snapshot.domainActors);
  const ids = new Set(domains ? timing.performers : demand.performers ?? timing.performers);
  const order = domains ? undefined : demand.performers?.map((id) => byId.get(id)!);
  const frameKey = (performer: string, type: string, path: readonly string[]): string =>
    `${performer.length}:${performer}:${type}:${path.map((p) => `${p.length}:${p}`).join("/")}`;
  const requested = new Set(demand.frames?.map((f) => frameKey(f.performer, f.type, f.path)));
  const keypoints = new Set(demand.keypoints);
  const shaped = new Set(demand.shapes);

  function reader({ fits, custody, contacts, retained = rigs }: prepareDraft.IState,
    { selected = false, flights, catches }: prepareDraft.IShown = {}): Reader {
    const gripContacts = carrying(custody, contacts);
    const complete = !selected || domains;
    const actors = complete ? undefined : order;
    const visible = actors && !groups ? [...new Set(actors)] : plans.map((_, index) => index);
    const projection = actors && !groups ? new Map(visible.map((id, i) => [id, i])) : undefined;
    const output = projection ? actors!.map((i) => projection.get(i)!) : actors;
    const interactions = flights
      ? [...timing.interactions, ...flights.interactions].sort((a, b) => a.filmSecond - b.filmSecond)
      : timing.interactions;
    const fracture = preparePropFracture(snapshot, interactions, request);
    const { actions, events } = moveMeetings(timing, flights?.meetings);
    return preparePerformanceReader({
      actions: actions.filter((row) => complete || ids.has(row.performer)),
      events: events.filter((event) => complete || ids.has(event.performer)),
      cues: timing.cues, interactions,
      footfalls: footfalls.filter((row) => ids.has(row.performer)), custody, contacts, simulations,
    }, complete ? timing.interval : demand.interval ?? timing.interval, (instant) => {
      const { filmSecond, side } = instant;
      const left = side === "left" || (side === undefined && filmSecond === terminal);
      const visibleCount = visible.length;
      const sampled: prepareActorReads.Sample[] = new Array(visibleCount);
      let hasErrors = false;
      for (let i = 0; i < visibleCount; ++i) {
        const index = visible[i]!;
        const row = reads.plan(index, instant, fits, groups || shaped.has(plans[index]!.id) ? "full" : "subject");
        sampled[i] = row;
        if (row.errors?.length) hasErrors = true;
      }
      if (hasErrors) {
        const errors: IAutoMovieCompilerFinding[] = [];
        for (let i = 0; i < visibleCount; ++i) {
          const rowErrors = sampled[i]!.errors;
          if (rowErrors?.length) errors.push(...rowErrors);
        }
        return { success: false, value: null, errors };
      }
      const keepAllFrames = !selected || recording || !pending.size;
      function project(index: number): Reader.ISubject {
        const subject = sampled[index]!.subject;
        const { id, bones, root } = subject;
        const rig = rigs.get(id);
        const polygon = selected && rig && bones ? projectPolygon(rig, root, bones) : null;
        const frames = keepAllFrames ? subject.frames : subject.frames.filter((frame) =>
          (frame.type === "joint" && keypoints.has(id)) || requested.has(frameKey(id, frame.type, frame.path)));
        const keepBones = !selected || recording || domainActors.has(id) || keypoints.has(id);
        return cloneSubjectSample(subject, {
          polygon,
          frames,
          bones: keepBones ? bones : null,
          face: faces.get(id)?.(filmSecond),
        });
      }
      // The rigid custody law binds a constant prop-to-grip frame. Only
      // contacts active on this side have a displacement in the sample.
      const inHand: Reader.IGrip[] = [];
      for (let i = 0; i < gripContacts.length; ++i) {
        const { contact: { start, end }, index } = gripContacts[i]!;
        if (left ? start < filmSecond && filmSecond <= end : start <= filmSecond && filmSecond < end)
          inHand.push({ contact: index, displacement: {
            position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
          } });
      }
      const performersOut: Reader.ISubject[] = output
        ? new Array(output.length)
        : new Array(visibleCount);
      if (output) {
        for (let i = 0; i < output.length; ++i) performersOut[i] = project(output[i]!);
      } else {
        for (let i = 0; i < visibleCount; ++i) performersOut[i] = project(i);
      }
      const shapesOut: ReturnType<typeof publishShape>[] = [];
      if (shaped.size) {
        for (let i = 0; i < visibleCount; ++i) {
          const row = sampled[i]!;
          if (shaped.has(row.subject.id)) {
            for (let j = 0; j < row.shapes.length; ++j) shapesOut.push(publishShape(row.shapes[j]!));
          }
        }
      }
      return { success: true, value: {
        filmSecond, performers: performersOut,
        shapes: shapesOut,
        flights: flights?.read(instant) ?? [], inHand, effects: [],
        groupContacts: groups?.read(instant, sampled) ?? [],
      } };
    }, undefined, { ...material, terminal, fits,
      movements: (id) => complete || ids.has(id) ? plans[byId.get(id) ?? -1]?.movements : undefined,
      releases: flights?.releases,
      placed: catches ? (id, instant) => {
        for (const plan of catches.values()) {
          const pose = plan.placed(id, instant);
          if (pose) return pose;
        }
        return held.placed(id, instant);
      } : held.placed,
      carrier: reads.carrier(fits),
      ...(fracture ? { fracture } : {}),
    }, undefined, rigs.size ? retained : undefined);
  }

  function context(state: prepareDraft.IState, prior: () => Reader = () => reader(state)): IGoalContext {
    const { fits, custody } = state;
    let whole: Reader | undefined;
    const fittedCarrier = reads.carrier(fits);
    const declarations = new Map(material.declarations.map((prop) => [prop.id, prop]));
    function resolvePropRoot(id: string, instant: Reader.IInstant, seen: Set<string> = new Set()): Frame | undefined {
      if (seen.has(id)) return undefined;
      seen.add(id);
      const decl = declarations.get(id);
      if (!decl || decl.tracks?.length) return undefined;
      const limit = instant.side === undefined && instant.filmSecond === terminal
        ? { filmSecond: terminal, side: "left" as const } : instant;
      const activeCustody = custody.find((row) => row.prop === id &&
        (limit.side === "left" ? row.interval.start < limit.filmSecond && limit.filmSecond <= row.interval.end
          : row.interval.start <= limit.filmSecond && limit.filmSecond < row.interval.end));
      if (activeCustody) {
        const anchor = byId.has(activeCustody.carrier)
          ? fittedCarrier(activeCustody.carrier, activeCustody.site, instant)
          : resolvePropSite(activeCustody.carrier, activeCustody.site, instant, seen);
        return anchor && Rigid.prepareCompose(anchor)(activeCustody.frame);
      }
      const placed = held.placed(id, limit);
      if (placed) return placed;
      if (decl.worn) {
        const anchor = fittedCarrier(decl.worn.subject, decl.worn.bone, instant);
        return anchor && Rigid.prepareCompose(anchor)(decl.worn.offset);
      }
      if (decl.mounted) {
        const anchor = resolvePropSite(decl.mounted.prop, decl.mounted.point, instant, seen);
        return anchor && Rigid.prepareCompose(anchor)(decl.mounted.offset);
      }
      if (decl.held || decl.mate) return undefined;
      return decl.frame;
    }
    function resolvePropSite(id: string, site: string | undefined, instant: Reader.IInstant, seen: Set<string> = new Set()): Frame | undefined {
      const root = resolvePropRoot(id, instant, seen);
      if (!root) return undefined;
      if (material.drives?.has(id)) return material.drives.at(id, site, instant, root);
      if (site === undefined) return root;
      const local = material.sites.get(id)?.get(site);
      return local && Rigid.prepareCompose(root)(local);
    }
    return {
      actors: new Set(byId.keys()), rigs, custody, grip: held.grip, regrip: held.regrip, terminal, handlebars: held.handlebars,
      declarations,
      driven: new Map(),
      base: (id, instant) => reads.base(id, instant, fits),
      props: { ...material, placed: held.placed,
        carrier(id, site, instant, chosen) {
          if (byId.has(id)) return fittedCarrier(id, site, instant, chosen);
          const place = site === undefined ? undefined : binding.cloth?.(id, site, instant);
          if (place !== undefined) return place ?? undefined;
          const direct = resolvePropSite(id, site, instant);
          if (direct) return direct;
          whole ??= prior();
          const frame = whole.prop(id, instant, site);
          return frame.success ? frame.value : undefined;
        },
      },
    };
  }

  return { reader, context, entry: (fits) => (id, instant) => {
    const sample = reads.sample(id, instant, fits);
    return sample?.errors?.length ? { success: false, value: null, errors: sample.errors } : sample?.subject;
  } };
}

/** Companion types of {@link prepareDraft}. */
export namespace prepareDraft {
  /** One state of the goals and of what the hands hold. */
  export interface IState {
    readonly fits: prepareActorReads.Fits;
    readonly custody: readonly Reader.ICustody[];
    readonly contacts: readonly Reader.IContact[];
    /** The rigs that a reader keeps, with the weight that each body turns out to bear. */
    readonly retained?: Rigs;
  }

  /** What a reader shows beyond the performers and their props. */
  export interface IShown {
    /** Whether the reader shows what the demand selects, and not everything. */
    readonly selected?: boolean;
    readonly flights?: IPreparedFlights;
    readonly catches?: ReadonlyMap<string, IInterceptPlan>;
  }

  export interface IDraft {
    reader(state: IState, shown?: IShown): Reader;
    /** @param prior The reader that places a prop whose way no fast path knows. */
    context(state: IState, prior?: () => Reader): IGoalContext;
    /** A performer as a trace enters from it, with what is wrong there. */
    entry(fits: prepareActorReads.Fits): NonNullable<IGoalContext["traceEntry"]>;
  }
}

/** The grips by which a hand carries the prop that it holds, by their place in the list. */
function carrying(custody: Reader["custody"], contacts: Reader["contacts"]) {
  return contacts.flatMap((contact, index) => {
    const { support, part, performer } = contact;
    if (contact.kind !== "grip" || support.kind !== "prop" || support.carries === false) return [];
    const site = part === "leftHand" ? "gripLeft" : part === "rightHand" ? "gripRight" : null;
    const attachment = custody.find((row) => row.carrier === performer && (row.site === site || row.site === contact.region) &&
      !row.moving && row.prop === support.subject && row.interval.start <= contact.start &&
      row.interval.end >= contact.end);
    return attachment ? [{ contact, index }] : [];
  });
}
