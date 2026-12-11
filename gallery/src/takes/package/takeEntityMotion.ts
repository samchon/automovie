import type { IAutoMovieModelPart, IAutoMovieMotionError, IAutoMovieRenderSoftPropFrame, IAutoMovieResult, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import { playgroundClothExchange } from "../../playground/package/playgroundClothExchange";
import { playgroundEntityGroupLaw } from "../../playground/package/playgroundEntityGroupLaw";
import { playgroundEntityLaw } from "../../playground/package/playgroundEntityLaw";
import { playgroundFracture } from "../../playground/package/playgroundFracture";
import { playgroundWaterLaw } from "../../playground/package/playgroundWaterLaw";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../structures/ITake";

/** Sample the entity plans on the same clock and track format as a human take. */
export function takeEntityMotion(
  composition: IPlaygroundComposition,
  motion: IPlaygroundComposition.IEntityMotion,
  fps: number,
  rootId: string,
  preview: boolean,
  observe?: (prepared: number, sampled: number, packed: number) => void,
): IAutoMovieResult.ISuccess<ITake, IAutoMovieMotionError>
  | IAutoMovieResult.IFailure<ITake | null, IAutoMovieMotionError> {
  const started: number = observe === undefined ? 0 : performance.now();
  if (composition.performers.length > 0 || composition.mutuals.length > 0)
    throw new Error("An entity study cannot contain a human chain");
  if (!(motion.end > 0 && motion.end < Infinity) ||
      (motion.laws.length === 0 && (motion.groups?.length ?? 0) === 0 &&
        (motion.water?.length ?? 0) === 0 && motion.cloth === undefined))
    throw new Error("An entity study needs a finite positive end and at least one law");

  const objects: IPlaygroundComposition.IObject[] = composition.objects ?? [];
  const bySubject: Map<string, IPlaygroundComposition.IObject> = new Map(
    objects.map((object) => [object.subject, object]),
  );
  if (bySubject.size !== objects.length)
    throw new Error("Each entity study object needs a unique subject");
  const plans: Map<string, playgroundEntityLaw.IPlan> = new Map();
  const models: Map<string, SceneArchetype.Model> = new Map();
  const tracks: IPlaygroundTimeline.ITrack[] = [];
  const fractures: ITake.IFracture[] = [];
  function objectFor(subject: string): IPlaygroundComposition.IObject {
    const object: IPlaygroundComposition.IObject | undefined = bySubject.get(subject);
    if (object === undefined) throw new Error(`No placed entity named ${subject}`);
    return object;
  }
  function modelFor(subject: string): SceneArchetype.Model {
    const present: SceneArchetype.Model | undefined = models.get(subject);
    if (present !== undefined) return present;
    const model: SceneArchetype.Model = SceneArchetype.model(objectFor(subject));
    models.set(subject, model);
    return model;
  }
  function register(name: string, subject: string, plan: playgroundEntityLaw.IPlan): void {
    if (plans.has(subject)) throw new Error(`Entity ${subject} has more than one law`);
    if (plan.start >= motion.end)
      throw new Error(`${name} starts after the end of its study`);
    plans.set(subject, plan);
    addTrack(name, subject, plan.start, plan.end, plan.instants);
  }
  function addTrack(
    name: string,
    subject: string,
    start: number,
    end: number,
    instants: playgroundEntityLaw.IPlan["instants"] = [],
  ): void {
    tracks.push({
      subject,
      spans: [{
        name,
        id: name,
        from: start,
        to: Math.min(end, motion.end),
        overlay: false,
        events: instants
          .filter(({ time }): boolean => time >= 0 && time <= motion.end)
          .map(({ name, time }): IPlaygroundTimeline.IEvent => ({ name, seconds: time })),
      }],
    });
  }
  for (const law of motion.laws) {
    const object: IPlaygroundComposition.IObject = objectFor(law.subject);
    const model = modelFor(law.subject);
    if (law.name === "AutoMovieMotionProp.fracture") {
      const { plan, fracture } = playgroundFracture(law, object, model, motion.end, composition.seed);
      register(law.name, law.subject, plan);
      if (fracture !== undefined) fractures.push(fracture);
    } else register(law.name, law.subject, playgroundEntityLaw(law, object, model, motion.end));
  }
  for (const law of motion.groups ?? []) {
    const group: readonly playgroundEntityLaw.IPlan[] = playgroundEntityGroupLaw(
      law,
      law.subjects.map(modelFor),
    );
    if (group.length !== law.subjects.length)
      throw new Error(`${law.name} did not prepare one plan per subject`);
    group.forEach((plan, index): void => register(law.name, law.subjects[index]!, plan));
  }
  const errors = [...plans.values()].flatMap((plan) => plan.errors ?? []);
  const warnings = [...plans.values()].flatMap((plan) => plan.warnings ?? []);
  if (errors.length > 0 && !preview)
    return { success: false, value: null, errors, warnings };
  const cloth: ReturnType<typeof playgroundClothExchange> | undefined =
    motion.cloth === undefined ? undefined : playgroundClothExchange(
      objectFor(motion.cloth.subject),
      objectFor(motion.cloth.capsule),
      motion.cloth.velocity,
      motion.end,
    );
  if (cloth !== undefined && motion.cloth !== undefined) {
    if (plans.has(motion.cloth.subject))
      throw new Error(`Entity ${motion.cloth.subject} has more than one displayed law`);
    register(motion.cloth.name, motion.cloth.capsule, cloth.prop);
    addTrack(motion.cloth.name, motion.cloth.subject, cloth.prop.start, cloth.prop.end);
  }
  const surfaceSubjects: Set<string> = new Set(
    motion.cloth === undefined ? [] : [motion.cloth.subject],
  );
  for (const law of motion.water ?? []) {
    if (surfaceSubjects.has(law.subject) || plans.has(law.subject))
      throw new Error(`Entity ${law.subject} has more than one displayed law`);
    surfaceSubjects.add(law.subject);
    addTrack(law.name, law.subject, 0, motion.end);
  }
  const waterReaders = (motion.water ?? []).map((law): {
    read: ReturnType<typeof playgroundWaterLaw>;
    hull?: number;
  } => {
    const pool: IPlaygroundComposition.IObject = objectFor(law.subject);
    if (law.name !== "AutoMovieMotionSail.prepareWake")
      return { read: playgroundWaterLaw(law, pool, motion.end) };
    const hull: IPlaygroundComposition.IObject = objectFor(law.params.hull);
    const length: number | undefined = modelFor(hull.subject).dimensions.length;
    const plane = motion.laws.find((candidate) =>
      candidate.name === "AutoMovieMotionSail.plane" && candidate.subject === hull.subject,
    );
    if (plane?.name !== "AutoMovieMotionSail.plane" || plane.params.speed !== law.params.speed ||
        hull.rotation !== undefined || length === undefined)
      throw new Error("A straight-run wake needs a planing hull at the declared speed and heading");
    return {
      read: playgroundWaterLaw(law, pool, motion.end, { length, heading: hull.yaw }),
      hull: objects.indexOf(hull),
    };
  });

  const readers: ((seconds: number) => SceneTrack.IPlacement[])[] = objects.map((object) => {
    const plan: playgroundEntityLaw.IPlan | undefined = plans.get(object.subject);
    if (plan === undefined) {
      const frame: SceneTrack.IPlacement = place(rootId, playgroundEntityLaw.placement(object));
      return (): SceneTrack.IPlacement[] => [frame];
    }
    return (seconds: number): SceneTrack.IPlacement[] => {
      const state: playgroundEntityLaw.ISample = plan.at(seconds);
      return [
        place(rootId, state.root),
        ...state.parts.map((part: IAutoMovieModelPart): SceneTrack.IPlacement =>
          place(SceneTrack.PROP_PART + part.id, part.transform === null ? IDENTITY : {
            position: part.transform.translation,
            rotation: part.transform.rotation,
          }),
        ),
      ];
    };
  });
  const count: number = AutoMovieRenderFrameGrid.last(motion.end, fps) + 1;
  const prepared: number = observe === undefined ? 0 : performance.now();
  const seconds: number[] = Array.from({ length: count }, (_, index) =>
    AutoMovieRenderFrameGrid.time(index, motion.end, fps),
  );
  const frames: SceneTrack.IPlacement[][][] = seconds.map((time) =>
    readers.map((read) => read(time)),
  );
  const water: ITake.IWater[] = waterReaders.map(({ read, hull }): ITake.IWater =>
    read(seconds, hull === undefined ? undefined : frames.map((frame): IAutoMovieVector3 => {
      const [x, y, z] = frame[hull]![0]!.position;
      return { x, y, z };
    })),
  );
  let fabric: ITake.ICloth | undefined;
  if (cloth !== undefined) {
    const first: IAutoMovieRenderSoftPropFrame = cloth.at(seconds[0]!);
    const { indices, uvs } = first.surface.mesh;
    fabric = {
      subject: first.subject,
      status: first.status,
      topology: { indices, uvs },
      frames: seconds.map((time, frame) => {
        const { mesh, ...surface } = frame === 0 ? first.surface : cloth.at(time).surface;
        return { ...surface, mesh: { positions: mesh.positions, normals: mesh.normals } };
      }),
    };
  }
  const sampled: number = observe === undefined ? 0 : performance.now();
  const orders: string[][] = frames[0]!.map((group) => group.map(({ bone }): string => bone));
  const take: ITake = {
    duration: motion.end,
    track: {
      fps,
      frames: count,
      duration: motion.end,
      orders,
      values: SceneTrack.encode(frames, orders),
    },
    reflection: [...AutoMovieHumanCanonicalBody.REFLECTION],
    figures: [],
    props: objects.map(({ subject }): string => subject),
    ...(water.length === 0 ? {} : { water }),
    ...(fabric === undefined ? {} : { cloth: fabric }),
    ...(fractures.length === 0 ? {} : { fractures }),
    timeline: { duration: motion.end, tracks },
  };
  observe?.(prepared - started, sampled - prepared, performance.now() - sampled);
  return errors.length === 0
    ? { success: true, value: take, warnings }
    : { success: false, value: take, errors, warnings };
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function place(bone: string, frame: IAutoMovieRigidTransform): SceneTrack.IPlacement {
  const { position, rotation } = frame;
  return {
    bone,
    position: [position.x, position.y, position.z],
    rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
  };
}
