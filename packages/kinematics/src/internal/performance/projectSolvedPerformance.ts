import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import {
  AutoMovieHumanModel,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerFinding,
  IAutoMovieMesh,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelSiteSample,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRequest as Request,
  IAutoMovieEnvironmentCollisionShape as Shape,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { withoutValue } from "../query-answer/withoutValue";
import type { ISolvedPerformance } from "./ISolvedPerformance";
import { MotionEnvelope } from "./MotionEnvelope";
import { carrierGeometry } from "./carrierGeometry";
import { clinicalBones } from "./clinicalBones";
import { humanSocket } from "./humanSocket";
import { prepareLeggedSurfaces } from "./prepareLeggedSurfaces";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { prepareRootTracks } from "./prepareRootTracks";
import { publishShape } from "./publishShape";
import { readPhysicalShape } from "./readPhysicalShape";
import { retainedMotion } from "./retainedMotion";
import { projectPolygon, rigSite, type IRig } from "./retainedRigs";
import { selectWindow } from "./selectWindow";
import { shapeId } from "./shapeId";
import { validateDemand } from "./validateDemand";

const TERMINAL_SITE = /^(?:thumb|index|middle|ring|little)(?:Tip|Pad)(?:Left|Right)$/;
const HUMAN_SOCKETS: ReadonlySet<string> = new Set([
  "gripLeft", "gripRight", "fistLeft", "fistRight", "palmLeft", "palmRight",
  "soleLeft", "soleRight", "heelLeft", "heelRight", "toeLeft", "toeRight",
  "ballLeft", "ballRight", "instepLeft", "instepRight", "seat", "back",
] satisfies AutoMovieHumanoidSocket[]);

/**
 * Project caller demand (interval, performers, shapes, mass, measures, keypoints,
 * polygon, display, frames) over an already-solved performance without re-solving motion.
 */
export function projectSolvedPerformance(
  scope: Request,
  solved: ISolvedPerformance,
  demand: Reader.IRequest,
  recording: boolean,
  notes?: Motion.IPlacedError[],
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
  const { snapshot } = solved;
  const { timing } = snapshot;
  const validated = validateDemand(timing.performers, timing.interval, demand);
  if (!validated.success) return validated;
  const selectedIds = validated.value;
  if (notes && solved.notes.length) notes.push(...solved.notes);
  const effectiveErrors = notes
    ? solved.errors
    : [...solved.errors, ...solved.travelErrors];
  const interval = demand.interval ?? timing.interval;
  const effectiveEnd = Math.min(interval.end, solved.end);
  if (effectiveEnd < interval.start)
    return { success: false, value: null, errors: [...effectiveErrors] };

  const domainActors = new Set(snapshot.domainActors);
  const shapedSet = new Set(demand.shapes);
  const massSet = new Set(demand.mass);
  const keypointSet = new Set(demand.keypoints);
  const polygonSet = new Set(demand.polygon);
  const displaySet = new Set(demand.display);
  const hasDemandFrames = !!demand.frames?.length;
  const hasDemandMeasures = !!demand.measures?.length;
  const needsExtraModel = recording || shapedSet.size > 0 || massSet.size > 0 || polygonSet.size > 0
    || displaySet.size > 0 || hasDemandFrames || hasDemandMeasures || keypointSet.size > 0;

  const rigs = new Map<string, IRig>(solved.rigs);
  const staticBones = new Map<string, NonNullable<Reader.ISubject["bones"]>>();
  const extraSolids = new Map<string, readonly ILocalSolid[]>();
  const extraShapesById = new Map<string, readonly Shape[]>();
  const extraDisplay = new Map<string, {
    readonly surfaces: Reader.ISubject["surfaces"];
    readonly bindings: readonly Reader.ISurface[];
    readonly legged?: ReturnType<typeof prepareLeggedSurfaces>;
  }>();
  const extraFrames = new Map<string, readonly ILocalFrame[]>();
  const planById = new Map<string, (typeof solved.plans)[number]>();
  for (let i = 0; i < solved.plans.length; ++i) {
    const plan = solved.plans[i]!;
    planById.set(plan.id, plan);
  }

  if (needsExtraModel) {
    const measuresBySubject = new Map<string, Set<keyof IAutoMovieBodyMeasure>>();
    for (const { subject, names } of demand.measures ?? []) {
      const set = measuresBySubject.get(subject) ??
        new Set<keyof IAutoMovieBodyMeasure>();
      for (const name of names) set.add(name);
      measuresBySubject.set(subject, set);
    }

    for (const id of selectedIds) {
      const entry = solved.subjects.get(id);
      if (!entry) continue;
      const { model, subject } = entry;
      const human = typeof model !== "string" && "target" in model && model.target === "human"
        ? { target: "human" as const, id: model.id, scope: model.scope }
        : undefined;
      let rig = rigs.get(id);
      let subjectBones = subject.bones;

      if (measuresBySubject.has(id) && !human)
        return motionFailure("motion.measure", "reference", id,
          "a measured human", "Body dimensions are unavailable for this performer.");
      if (massSet.has(id) && !human)
        return motionFailure("motion.mass", "parameter", id,
          "a canonical human", "Segment mass requires a human rig.");
      if (polygonSet.has(id) && !human)
        return motionFailure("motion.frame", "parameter", id,
          "a canonical human", "Only Human supplies polygon bind slots.");

      // Resolve static human skeleton bones on demand when the actor had no motion during solve.
      if (human && !subjectBones && (recording || keypointSet.has(id) || shapedSet.has(id)
          || massSet.has(id) || polygonSet.has(id)
          || demand.frames?.some((f) => f.performer === id && (f.type === "joint" || f.type === "site" || f.type === "display-site")))) {
        const humanoid = scope.model.product(human, { type: "humanoid" });
        if (!humanoid.success) return withoutValue(humanoid);
        const { skeleton } = humanoid.value;
        const resolve = K.prepareResolvePose(
          skeleton,
          AutoMovieGeometryHumanoidJointAxes,
          AutoMovieHumanoidRestFrame,
        );
        const base = subject.motion?.pose ??
          { skeleton: skeleton.id, root: null, joints: [] };
        const posed = subject.clinical
          ? clinicalBones(skeleton, subject.clinical.projection)
          : resolve(base);
        subjectBones = K.indexResolvedBones(posed);
        staticBones.set(id, subjectBones);
        const parents = new Map(
          skeleton.bones.map(({ bone, parent }) => [bone, parent]),
        );
        rig = {
          ...(rig ?? { sites: new Map(), human: true }),
          parents,
          skeleton,
          human: true,
          resolve: (pose) => K.indexResolvedBones(resolve(pose)),
        };
        rigs.set(id, rig);
      }

      // Additive polygon bind projection.
      if (polygonSet.has(id) && human && !rig?.display) {
        const humanoid = scope.model.product(human, { type: "humanoid" });
        if (!humanoid.success) return withoutValue(humanoid);
        const bind = scope.model.product(human, { type: "polygonBind" });
        if (!bind.success) return withoutValue(bind);
        const display = AutoMovieHumanModel.prepareDisplay(
          humanoid.value,
          bind.value,
        );
        rig =
          rig ? { ...rig, display } : { parents: new Map(), sites: new Map(), human: true, display };
        rigs.set(id, rig);
      }

      // Additive mass & measure projection.
      const neededMeasures = new Set<keyof IAutoMovieBodyMeasure>(
        measuresBySubject.get(id) ?? [],
      );
      if (massSet.has(id) && shapedSet.has(id) && human) {
        neededMeasures.add("hipHeight");
        neededMeasures.add("stature");
      }
      if (human && neededMeasures.size) {
        const current = new Map<keyof IAutoMovieBodyMeasure, number>(
          rig?.measures,
        );
        for (const name of neededMeasures) {
          if (current.has(name)) continue;
          const measurement = scope.model.product(human, {
            type: "bodyMeasure",
            name,
          });
          if (measurement.success) current.set(name, measurement.value);
          else if (measuresBySubject.get(id)?.has(name))
            return withoutValue(measurement);
        }
        rig = {
          ...(rig ?? { parents: new Map(), sites: new Map(), human: true }),
          measures: current,
          hipHeight: current.get("hipHeight") ?? rig?.hipHeight,
          stature: current.get("stature") ?? rig?.stature,
        };
        rigs.set(id, rig);
      }
      if (massSet.has(id) && human && !rig?.segments) {
        const body = scope.model.product(human, { type: "humanSegments" });
        if (!body.success) return withoutValue(body);
        rig =
          { ...(rig ?? { parents: new Map(), sites: new Map(), human: true }), segments: body.value };
        rigs.set(id, rig);
      }
      if (massSet.has(id) && shapedSet.has(id) && human) {
        const soles = [
          "heelLeft",
          "ballLeft",
          "toeLeft",
          "heelRight",
          "ballRight",
          "toeRight",
        ] as const;
        if (soles.some((site) => !rig?.sites.has(site))) {
          const sites = new Map(rig?.sites);
          for (const site of soles) {
            if (sites.has(site)) continue;
            const res = scope.model.product(human, {
              type: "humanoidSite",
              site,
            });
            if (res.success) sites.set(site, humanSocket(res.value));
          }
          rig = { ...(rig ?? { parents: new Map(), human: true }), sites };
          rigs.set(id, rig);
        }
      }

      // Additive shapes projection.
      if (shapedSet.has(id) && !entry.shapes.length) {
        const shapes: Shape[] = [];
        if (human && rig && subjectBones) {
          let geometry = rig.geometry ?? rig.segments;
          if (!geometry) {
            const solids = scope.model.product(human, { type: "solids" });
            if (!solids.success) return withoutValue(solids);
            const built = carrierGeometry(rig.parents, solids.value);
            if (!built) return motionFailure("motion.frame", "reference", id,
              "posed carriers for all solids", "A query collider has no matching physical bone.");
            geometry = built;
            rig = { ...rig, geometry: built };
            rigs.set(id, rig);
          }
          for (const segment of geometry.segments) {
            const local = rigSite(rig, subjectBones, segment.bone);
            if (!local && segment.shapes.length)
              return motionFailure("motion.frame", "reference", segment.bone,
                "a reachable collider carrier", "The physical segment is absent from this pose.");
            if (!local) continue;
            const frame = Rigid.prepareCompose(subject.root)(local);
            for (const shape of segment.shapes) {
              const { id: key, transform, material, ...geom } = shape;
              shapes.push({
                id: shapeId(id, segment.bone, key),
                entryId: id,
                partId: segment.bone,
                bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
                  frame,
                ),
                frame: Rigid.prepareCompose(frame)(transform),
                anchored: false,
                geometry: geom,
                material: null,
              });
            }
          }
        } else if (!human) {
          const solids: IAutoMovieResult<IAutoMovieModelProducts["solids"], IAutoMovieCompilerFinding, IAutoMovieModelProducts["solids"] | null> =
            scope.model.product(model, { type: "solids" });
          if (!solids.success) return withoutValue(solids);
          const toWorld = Rigid.prepareCompose(subject.root);
          for (const [partId, list] of Object.entries(solids.value)) {
            for (const shape of list) {
              const { id: key, transform, material, ...geom } = shape;
              shapes.push({
                id: shapeId(id, partId, key),
                entryId: id,
                partId,
                bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
                  subject.root,
                ),
                frame: toWorld(transform),
                anchored: false,
                geometry: geom,
                material: typeof model !== "string" && "model" in model
                  ? (model.model.surfaces[partId] ?? model.model.material)
                  : null,
              });
            }
          }
        }
        if (shapes.length) {
          extraShapesById.set(id, shapes);
          const toLocal = Rigid.prepareRelative(subject.root);
          extraSolids.set(
            id,
            shapes.map((shape) => {
              const physical = readPhysicalShape(shape);
              const anchor = rig?.human && subjectBones && shape.partId
                ? rigSite(rig, subjectBones, shape.partId)
                : undefined;
              const relative = toLocal(shape.frame);
              return {
                shape,
                frame: anchor
                  ? Rigid.prepareRelative(anchor)(relative)
                  : relative,
                carrier: anchor ? shape.partId : null,
                bounds: physical
                  ? AutoMovieGeometryPhysics.preparePhysicalShapeBounds(
                      physical,
                    )
                  : null,
              };
            }),
          );
        }
      }

      // Additive display mesh projection.
      if (displaySet.has(id) && !subject.surfaces.length) {
        const publication: ReturnType<Model["compile"]> = typeof model !== "string" && "model" in model
          ? { success: true, value: model }
          : scope.model.compile(model);
        if (!publication.success) return withoutValue(publication);
        const surfaces: IAutoMovieMesh[] = [];
        const bindings: Reader.ISurface[] = [];
        for (const part of publication.value.model.parts) {
          if (part.geometry.type !== "mesh") continue;
          const mesh: IAutoMovieMesh = part.geometry.mesh;
          const count: number = mesh.positions.length / 3;
          const rows: number[] = Array.from({ length: count }, (_, i) => i);
          surfaces.push(mesh);
          bindings.push({
            mesh: part.id,
            part: [part.id],
            bind: publication.value.key,
            rows,
            physicalVertices: rows.map(
              (i) => mesh.physicalVertices?.vertices[i] ?? i,
            ),
          });
        }
        const plan = planById.get(id);
        const legged = surfaces.length && plan?.movements.some(({ body }) => body.skin)
          ? prepareLeggedSurfaces({ ...subject, surfaces, bindings })
          : undefined;
        extraDisplay.set(id, { surfaces, bindings, legged });
      }

      // Additive frame / keypoint projection.
      const requests: Reader.IFrameRequest[] = demand.frames?.filter((f) => f.performer === id) ??
        [];
      if (keypointSet.has(id) && subjectBones) {
        for (const bone of subjectBones) {
          if (!bone) continue;
          if (
            !requests.some((frame) => frame.type === "joint" && frame.path.length === 1 && frame.path[0] === bone.bone)
          )
            requests.push({ performer: id, type: "joint", path: [bone.bone] });
        }
      }
      if (requests.length) {
        const placement = Transform.of(
          subject.root.position,
          subject.root.rotation,
        );
        const existingKeys = new Set(
          subject.frames.map(
            (f) => `${f.type}:${f.path.join("/")}:${f.type === "part" ? f.feature : ""}`,
          ),
        );
        const missingRequests = requests.filter(
          (f) => !existingKeys.has(`${f.type}:${f.path.join("/")}:${f.type === "part" ? f.feature : ""}`),
        );
        if (missingRequests.length) {
          for (const frame of missingRequests) {
            if (frame.type !== "part" && frame.path.length !== 1)
              return motionFailure("motion.frame", "reference", frame.path.join("/"),
                "a frame in the selected rig", "Nested paths cannot be resolved by their final name alone.");
            if (
              frame.type === "display-site" &&
              (subject.clinical ||
              (human ? !TERMINAL_SITE.test(frame.path[0]) : subject.motion))
            )
              return motionFailure("motion.frame", "service", frame.path[0],
                "a corrected display binding", "The deformed site requires its surface binding.");
          }
          const modelSites: string[] = missingRequests
            .filter((f) => !human && (f.type === "site" || f.type === "display-site"))
            .map((f) => f.path[f.path.length - 1]!);
          let reader: IAutoMovieModelReader | undefined;
          const joints = new Map<string, IAutoMovieTransform>();
          if (
            modelSites.length ||
            missingRequests.some((f) => f.type === "joint" && !rig?.parents.has(f.path[0] as never))
          ) {
            const prepared = scope.model.prepare(model, {
              tables: modelSites.length ? ["site"] : [],
              sites: modelSites,
            });
            if (!prepared.success) return withoutValue(prepared);
            reader = prepared.value;
            for (const joint of reader.joints) {
              const parent = joint.parent === null
                ? placement
                : joints.get(joint.parent);
              if (parent)
                joints.set(joint.id, Transform.compose(parent, joint.rest));
            }
          }
          const toLocal = Rigid.prepareRelative(subject.root);
          const resolvedFrames: ILocalFrame[] = [];
          for (const frame of missingRequests) {
            const name = frame.path[frame.path.length - 1]!;
            let world: IAutoMovieTransform | undefined;
            if (frame.type === "joint") {
              const local = rig &&
                subjectBones &&
                rigSite(rig, subjectBones, name);
              world =
                local ? Transform.compose(placement, Transform.of(local.position, local.rotation)) : joints.get(name);
            } else if (
              human &&
              (frame.type === "site" ||
              frame.type === "display-site")
            ) {
              if (rig && !rig.sites.has(name)) {
                if (!isHumanSite(name)) {
                  return motionFailure(
                    "motion.frame",
                    "reference",
                    name,
                    "a measured socket or region",
                    "The Human site name is unknown.",
                  );
                }
                const loaded = scope.model.product(human, {
                  type: "humanoidSite",
                  site: name,
                });
                if (!loaded.success) return withoutValue(loaded);
                const sites = new Map(rig.sites);
                sites.set(name, humanSocket(loaded.value));
                rig = { ...rig, sites };
                rigs.set(id, rig);
              }
              const local = rig &&
                subjectBones &&
                rigSite(rig, subjectBones, name);
              if (local)
                world =
                  Transform.compose(placement, Transform.of(local.position, local.rotation));
            } else if (frame.type === "part") {
              const features = scope.model.product(model, { type: "features" });
              if (!features.success) return withoutValue(features);
              const matches = features.value.filter((f) => f.source.feature === frame.feature
                && f.source.path.length === frame.path.length
                && f.source.path.every((key, i) => key === frame.path[i]));
              if (matches.length === 1)
                world = Transform.compose(placement, matches[0]!.frame);
            } else {
              const res: IAutoMovieResult<IAutoMovieModelSiteSample, IAutoMovieCompilerFinding, IAutoMovieModelSiteSample | null> =
                reader!.read({ type: "site", id: name, state: {}, placement });
              if (!res.success) return withoutValue(res);
              world = res.value.frame;
            }
            if (!world) return motionFailure("motion.frame", "reference", name, "a unique requested frame",
              "No frame belongs to that subject and path.");
            resolvedFrames.push({
              frame,
              scale: world.scale,
              relative: toLocal({
                position: world.translation,
                rotation: world.rotation,
              }),
            });
          }
          extraFrames.set(id, resolvedFrames);
        }
      }
    }
  }

  const effectiveInterval = { start: interval.start, end: effectiveEnd };
  const requestedFrameKeys = new Set<string>();
  if (demand.frames) {
    for (let i = 0; i < demand.frames.length; ++i) {
      const f = demand.frames[i]!;
      requestedFrameKeys.add(`${f.performer}:${f.type}:${f.path.join("/")}`);
    }
  }
  let rigsChanged = rigs.size !== solved.rigs.size;
  if (!rigsChanged) {
    for (const [id, r] of rigs) {
      if (r !== solved.rigs.get(id)) {
        rigsChanged = true;
        break;
      }
    }
  }
  const needCustomProjection = staticBones.size > 0 || extraSolids.size > 0 || extraDisplay.size > 0
    || extraFrames.size > 0 || polygonSet.size > 0 || rigsChanged
    || hasDemandFrames || (solved.pendingCount > 0 && !recording)
    || (domainActors.size > 0 && !recording);

  const poseAddedSolids = (
    rig: IRig | undefined,
    actor: Reader.ISubject,
    actorBones: Reader.ISubject["bones"],
    addedSolids: NonNullable<ReturnType<typeof extraSolids.get>>,
    out: Shape[],
  ): Shape[] => {
    const world = Rigid.prepareCompose(actor.root);
    const anchors = rig && actorBones
      ? new Map<string, Frame | undefined>()
      : undefined;
    for (let i = 0; i < addedSolids.length; ++i) {
      const { shape, frame, bounds, carrier } = addedSolids[i]!;
      let anchor: Frame | undefined;
      if (carrier && anchors) {
        if (anchors.has(carrier)) anchor = anchors.get(carrier);
        else {
          anchor = rigSite(rig!, actorBones!, carrier);
          anchors.set(carrier, anchor);
        }
      }
      const posed = world(anchor ? Rigid.prepareCompose(anchor)(frame) : frame);
      out.push(
        publishShape({
          ...shape,
          frame: posed,
          bounds: bounds ? bounds(posed) : shape.bounds,
        }),
      );
    }
    return out;
  };

  let projected: Reader;
  if (!needCustomProjection) {
    const restricted = selectWindow(
      solved.reader,
      { ...demand, interval: effectiveInterval },
      !recording,
      shapedSet.size > 0 || solved.hasPassages,
    );
    if (!restricted.success) return restricted;
    projected = restricted.value;
  } else {
    const selectedSet = new Set(selectedIds);
    const keepOrder = demand.performers;
    projected = preparePerformanceReader({
      ...solved.reader,
      actions: solved.reader.actions.filter((row) => selectedSet.has(row.performer)
        && row.interval.end >= effectiveInterval.start && row.interval.start <= effectiveInterval.end),
      footfalls: solved.reader.footfalls.filter((row) => selectedSet.has(row.performer)),
      events: solved.reader.events.filter((row) => selectedSet.has(row.performer)),
    }, effectiveInterval, (instant) => {
      const sample = solved.reader.read(instant);
      if (!sample.success) return sample;
      const performers = sample.value.performers;
      const byId = keepOrder && performers.length > 1 ? new Map<string, Reader.ISubject>() : undefined;
      if (byId)
        for (let i = 0; i < performers.length; ++i)
        byId.set(performers[i]!.id, performers[i]!);
      const actors: Reader.ISubject[] = [];
      const shapes: Shape[] = [];
      for (let i = 0; i < sample.value.shapes.length; ++i) {
        const s = sample.value.shapes[i]!;
        if (shapedSet.has(s.entryId)) shapes.push(s);
      }
      const left = instant.side === "left";
      const count = keepOrder ? keepOrder.length : performers.length;
      for (let idx = 0; idx < count; ++idx) {
        const actor = keepOrder
          ? (byId ? byId.get(keepOrder[idx]!) : performers[0]?.id === keepOrder[idx] ? performers[0] : undefined)
          : performers[idx];
        const id = keepOrder ? keepOrder[idx]! : actor!.id;
        if (!actor) return motionFailure("motion.window", "reference", id,
          "an active performer", "The requested performer is absent at this instant.");
        const rig = rigs.get(id);
        const actorBones = actor.bones ?? staticBones.get(id) ?? null;
        const addedSolids = extraSolids.get(id);
        if (addedSolids && shapedSet.has(id))
          poseAddedSolids(rig, actor, actorBones, addedSolids, shapes);
        const plan = planById.get(id);
        let entity: (typeof solved.plans)[number]["movements"][number] | undefined;
        if (plan?.movements.length) {
          for (let i = plan.movements.length - 1; i >= 0; i--) {
            const row = plan.movements[i]!;
            if (
              row.body.start < instant.filmSecond || (row.body.start === instant.filmSecond && !left)
            ) {
              entity = row;
              break;
            }
          }
        }
        const display = extraDisplay.get(id);
        const addedFrames = extraFrames.get(id);
        const filterFrames = solved.pendingCount > 0 && !recording;
        const keepKeypoints = keypointSet.has(id);
        let frames: readonly Reader.IFrame[] = actor.frames;
        if (addedFrames?.length || filterFrames) {
          const outFrames: Reader.IFrame[] = [];
          for (let i = 0; i < actor.frames.length; ++i) {
            const frame = actor.frames[i]!;
            if (!filterFrames || (frame.type === "joint" && keepKeypoints)
                || requestedFrameKeys.has(`${id}:${frame.type}:${frame.path.join("/")}`))
              outFrames.push(frame);
          }
          if (addedFrames?.length) {
            const world = Rigid.prepareCompose(actor.root);
            for (let i = 0; i < addedFrames.length; ++i) {
              const { frame, relative, scale } = addedFrames[i]!;
              if (filterFrames && !(frame.type === "joint" && keepKeypoints)
                  && !requestedFrameKeys.has(`${id}:${frame.type}:${frame.path.join("/")}`))
                continue;
              const link = frame.type === "part" ? null : entity?.body.frame(
                frame.type === "joint" ? "link" : "site", frame.path[0]!, Math.min(instant.filmSecond, entity.stop));
              const bone = rig && actorBones && (frame.type === "joint" || frame.type === "site"
                || (rig.human && frame.type === "display-site"))
                ? rigSite(rig, actorBones, frame.path[0], actor.motion?.pose.compression) : undefined;
              const posed = link ?? world(bone ?? relative);
              outFrames.push({ ...frame, world: Transform.of(posed.position, posed.rotation, scale) });
            }
          }
          frames = outFrames;
        }
        const keepBones = recording || domainActors.has(id) || keypointSet.has(id);
        const surfaces = display
          ? (display.legged && entity?.body.skin
            ? display.legged(entity.body.skin(Math.min(instant.filmSecond, entity.stop)))
            : display.surfaces)
          : actor.surfaces;
        actors.push({
          ...actor,
          frames,
          surfaces,
          bindings: display ? display.bindings : actor.bindings,
          polygon: polygonSet.has(id) && rig && actorBones ? projectPolygon(rig, actor.root, actorBones) : actor.polygon,
          bones: keepBones ? actorBones : null,
        });
      }
      return { success: true, value: { ...sample.value, performers: actors, shapes } };
    }, solved.reader, undefined, undefined, rigs.size ? rigs : undefined, keepOrder ? selectedSet : undefined);

    if (!solved.hasGroups && !solved.hasDomains) {
      if (extraShapesById.size > 0) {
        const mergedPlans = solved.plans.map((plan) => {
          const added = extraShapesById.get(plan.id);
          if (!added) return plan;
          if (!plan.animated) {
            const entry = solved.subjects.get(plan.id)!;
            return prepareRootTracks(
              entry.subject,
              added,
              timing.tracks,
              timing.interval,
              plan.movements,
              rigs.get(plan.id),
              undefined,
              undefined,
            );
          }
          const addedSolids = extraSolids.get(plan.id);
          const rig = rigs.get(plan.id);
          if (!addedSolids) return plan;
          return {
            ...plan,
            sample(
              ...args: Parameters<typeof plan.sample>
            ): ReturnType<typeof plan.sample> {
              const res = plan.sample(...args);
              if (res.errors?.length || res.shapes.length) return res;
              const actor = res.subject;
              const actorBones = actor.bones ?? staticBones.get(plan.id) ?? null;
              return {
                ...res,
                shapes: poseAddedSolids(rig, actor, actorBones, addedSolids, []),
              };
            },
          };
        });
        Object.defineProperty(projected, retainedMotion, {
          value: new MotionEnvelope(mergedPlans, snapshot.selection, projected),
        });
      } else if (retainedMotion in solved.reader) {
        Object.defineProperty(projected, retainedMotion, {
          value: solved.reader[retainedMotion],
        });
      }
    }
  }

  const blocked = notes?.some((note) => note.severity === "error") ?? false;
  return effectiveErrors.length || blocked
    ? { success: false, errors: [...effectiveErrors], value: projected }
    : { success: true, value: projected };
}

function isHumanSite(name: string): name is Model.IHumanoidSite["site"] {
  return TERMINAL_SITE.test(name) || name === "palmBearingLeft" || name === "palmBearingRight"
    || name === "thighInnerLeft" || name === "thighInnerRight"
    || HUMAN_SOCKETS.has(name) || Object.hasOwn(K.HUMANOID_SURFACE_REGION_TABLE, name);
}

interface ILocalSolid {
  readonly shape: Shape;
  readonly frame: Frame;
  readonly carrier: string | null;
  readonly bounds: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds> | null;
}

interface ILocalFrame {
  readonly frame: Reader.IFrameRequest;
  readonly scale: IAutoMovieTransform["scale"];
  readonly relative: Frame;
}
