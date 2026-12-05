import {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometrySelector,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWorldDesign,
  type AutoMovieHumanoidBone,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieResolvedBone,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineBeat } from "../film/AutoMovieEngineBeat";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";

/**
 * Read actor roots, bones and pose summaries from borrowed compiled shots at
 * shot-local seconds; ambiguous actors and unresolved records throw.
 */
export function createGeometryActorReader(
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
): IAutoMovieGeometryActorReader {
  return {
    prepareSelector: (
      selector: IAutoMovieGeometrySelector,
      world: Pick<IAutoMovieWorldDesign, "landmarks"> | null,
      shot?: string,
    ): ((t: number) => IAutoMovieVector3) => {
      const reading = prepareSelector(selector, world, shots, shot);
      return (t) => reading.sample(t);
    },
    prepareSelectorPair: (from, to, world, shot) =>
      prepareSelectorPair(from, to, world, shots, shot),
    find: (
      actor: string,
      shot?: string,
    ): IAutoMovieGeometryActorReader.ICompiledActor =>
      findCompiledActor(shots, actor, shot),
    prepareSpatial: (actor) => prepareActorSpatial(actor).sample,
    preparePositions,
    preparePose: (
      actor: string,
      shot: string | undefined,
    ): ((t: number) => Record<string, number | string | boolean>) =>
      prepareActorPose(shots, actor, shot),
  };
}

function prepareSelectorPair(
  from: IAutoMovieGeometrySelector,
  to: IAutoMovieGeometrySelector,
  world: Pick<IAutoMovieWorldDesign, "landmarks"> | null,
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  shot?: string,
): (t: number) => [IAutoMovieVector3, IAutoMovieVector3] {
  if (from.kind === "actor" && to.kind === "actor" && from.actor === to.actor) {
    return prepareOrRefuse(() => {
      const actor = findCompiledActor(shots, from.actor, shot);
      const sample = prepareActorSpatial(actor).sample;
      const readFrom = prepareActorSelector(from, actor);
      const readTo = from.bone === to.bone
        ? readFrom
        : prepareActorSelector(to, actor);
      return (t: number): [IAutoMovieVector3, IAutoMovieVector3] => {
        const spatial = sample(t);
        const left = readFrom(spatial);
        return [left, readFrom === readTo ? left : readTo(spatial)];
      };
    });
  }
  const objectClocks: IShotObjects[] = [];
  function objectsOf(
    compiled: IAutoMovieCompiledShotSource,
  ): AutoMovieEngineSequence.ISampleClipSequence {
    const previous = objectClocks.find((entry) => entry.compiled === compiled);
    if (previous !== undefined) return previous.objects;
    const objects = prepareObjects(compiled);
    objectClocks.push({ compiled, objects });
    return objects;
  }
  function bind(selector: IAutoMovieGeometrySelector): IPreparedSelector {
    try {
      return prepareSelector(selector, world, shots, shot, objectsOf);
    } catch (error) {
      return {
        sample: (): never => {
          throw error;
        },
      };
    }
  }
  const readFrom = bind(from);
  const readTo = bind(to);
  const shared =
    readFrom.objects === readTo.objects ? readFrom.objects : undefined;
  return (t) => {
    const channels: SampleObjects | undefined =
      shared === undefined ? undefined : readChannels(shared, t);
    return [readFrom.sample(t, channels), readTo.sample(t, channels)];
  };
}

function prepareSelector(
  selector: IAutoMovieGeometrySelector,
  world: Pick<IAutoMovieWorldDesign, "landmarks"> | null,
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  shot?: string,
  objectsOf = prepareObjects,
): IPreparedSelector {
  if (selector.kind === "point") return { sample: () => selector.position };
  if (selector.kind === "landmark") {
    const landmark: IAutoMovieWorldDesign["landmarks"][number] | undefined =
      world?.landmarks.find(
        (item: IAutoMovieWorldDesign["landmarks"][number]): boolean =>
          item.id === selector.landmark,
      );
    if (landmark === undefined)
      throw new Error(
        `Landmark "${selector.landmark}" does not exist. Inspect current world landmarks.`,
      );
    return { sample: () => landmark.position };
  }
  const actor: IAutoMovieGeometryActorReader.ICompiledActor = findCompiledActor(
    shots,
    selector.actor,
    shot,
  );
  const objects = objectsOf(actor.compiled);
  const read: IPreparedActorSpatial["sample"] = prepareActorSpatial(
    actor,
    objects,
  ).sample;
  const point = prepareActorSelector(selector, actor);
  return { objects, sample: (t, channels) => point(read(t, channels)) };
}

function prepareActorSelector(
  selector: Extract<IAutoMovieGeometrySelector, { kind: "actor" }>,
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
): (spatial: IAutoMovieGeometryActorReader.ISpatialSample) => IAutoMovieVector3 {
  if (selector.bone === undefined) return (spatial) => spatial.position;
  const rig: IAutoMovieSkeleton | null = actor.model.skeleton;
  const resolve = rig === null
    ? null
    : prepareOrRefuse(() =>
        AutoMovieEngineKinematics.prepareResolvePose(
          rig,
          AutoMovieEngineHumanoidJointAxes,
          undefined,
          undefined,
          [selector.bone as AutoMovieHumanoidBone],
        ),
      );
  return (spatial): IAutoMovieVector3 => {
    if (resolve === null)
      throw new Error(
        `Actor "${selector.actor}" has no skeleton, so bone "${selector.bone}" cannot resolve.`,
      );
    const [bone]: IAutoMovieResolvedBone[] = resolve(spatial.pose);
    if (bone === undefined)
      throw new Error(
        `Actor "${selector.actor}" has no resolved bone "${selector.bone}". Correct the selector or rig.`,
      );
    const rootPoint: IAutoMovieVector3 = spatial.poseRoot === null
      ? bone.worldPosition
      : AutoMovieEngineBeat.placeTransformedPoint(
          AutoMovieEngineTransform.of(
            spatial.poseRoot.translation,
            spatial.poseRoot.rotation,
          ),
          bone.worldPosition,
        );
    return AutoMovieEngineBeat.placeTransformedPoint(
      spatial.nodeTransform,
      rootPoint,
    );
  };
}

function findCompiledActor(
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  actor: string,
  shotId?: string,
): IAutoMovieGeometryActorReader.ICompiledActor {
  const candidates: IAutoMovieCompiledShotSource[] =
    shotId === undefined
      ? [...shots.values()]
      : [shots.get(shotId)].flatMap(
          (
            value: IAutoMovieCompiledShotSource | undefined,
          ): IAutoMovieCompiledShotSource[] =>
            value === undefined ? [] : [value],
        );
  const matches: IAutoMovieGeometryActorReader.ICompiledActor[] = [];
  for (const compiled of candidates) {
    const node:
      | IAutoMovieGeometryActorReader.ICompiledActor["node"]
      | undefined = compiled.scene.nodes.find(
      (item: IAutoMovieGeometryActorReader.ICompiledActor["node"]): boolean =>
        item.id === actor,
    );
    if (node === undefined) continue;
    matches.push(requireModel(compiled, node));
  }
  if (matches.length > 1)
    throw new Error(
      `Actor "${actor}" appears in multiple compiled shots (${matches
        .map(
          (match: IAutoMovieGeometryActorReader.ICompiledActor): string =>
            match.compiled.shot.id,
        )
        .join(
          ", ",
        )}). Supply the shot id so geometry never depends on file order.`,
    );
  if (matches.length === 1) return matches[0]!;
  throw new Error(
    `Actor "${actor}" does not exist${shotId === undefined ? "" : ` in shot "${shotId}"`} in current compiled scenes. Compile the owning shot or correct the selector.`,
  );
}

function requireModel(
  compiled: IAutoMovieCompiledShotSource,
  node: IAutoMovieGeometryActorReader.ICompiledActor["node"],
): IAutoMovieGeometryActorReader.ICompiledActor {
  const model: IAutoMovieGeometryActorReader.ICompiledActor["model"] | undefined =
    compiled.models.find((item) => item.id === node.model);
  if (model === undefined)
    throw new Error(
      `Actor "${node.id}" references missing model "${node.model}" in shot "${compiled.shot.id}". Recompile corrected source.`,
    );
  return { compiled, node, model };
}

function prepareActorSpatial(
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
  objects: AutoMovieEngineSequence.ISampleClipSequence = prepareObjects(
    actor.compiled,
  ),
): IPreparedActorSpatial {
  const { node, model } = actor;
  const skeleton: IAutoMovieSkeleton | null = model.skeleton;
  return prepareActorSample(
    actor,
    objects,
    AutoMovieEngineMotionSampling.prepareSamplePose,
    (): IAutoMoviePose =>
      node.pose ?? { skeleton: skeleton?.id ?? "unrigged", root: null, joints: [] },
    (pose, nodeTransform): IAutoMovieGeometryActorReader.ISpatialSample => ({
      pose: { ...pose, root: null },
      nodeTransform,
      poseRoot: pose.root,
      position: actorPosition(pose.root, nodeTransform),
    }),
  );
}

/**
 * Bind the same shot placement and motion offset for either a pose or its root.
 */
function prepareActorSample<State, Result>(
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
  objects: AutoMovieEngineSequence.ISampleClipSequence,
  prepareMotion: (
    motion: IAutoMovieCompiledShotSource["motions"][number],
  ) => (t: number) => State,
  heldAt: () => State,
  resolve: (state: State, nodeTransform: IAutoMovieTransform) => Result,
): { sample: (t: number, sampleObjects?: SampleObjects) => Result; held: boolean } {
  const { compiled, node } = actor;
  const id: string = node.id;
  const performance:
    | IAutoMovieCompiledShotSource["shot"]["performances"][number]
    | undefined = compiled.shot.performances.find(
      (
        item: IAutoMovieCompiledShotSource["shot"]["performances"][number],
      ): boolean => item.node === id,
    );
  const motionId: string | null =
    performance === undefined ? node.motion : performance.motion;
  const motion: IAutoMovieCompiledShotSource["motions"][number] | undefined =
    motionId === null ? undefined : compiled.motions.find(
      (item: IAutoMovieCompiledShotSource["motions"][number]): boolean =>
        item.id === motionId,
    );
  const stateAt: (t: number) => State = motionId === null
    ? heldAt
    : motion === undefined
      ? () => {
          throw new Error(
            `Actor "${id}" references missing motion "${motionId}". Recompile the shot source.`,
          );
        }
      : prepareOrRefuse(() => prepareMotion(motion));
  const translationPlace: number = objects.keys.indexOf(
    `node:${id}:translation`,
  );
  const rotationPlace: number = objects.keys.indexOf(`node:${id}:rotation`);
  const scalePlace: number = objects.keys.indexOf(`node:${id}:scale`);
  function sample(t: number, sampleObjects: SampleObjects = objects.sample): Result {
    if (t < 0 || t > compiled.shot.duration)
      throw new Error(
        `Actor sample time ${t} is outside shot "${compiled.shot.id}" duration 0..${compiled.shot.duration}. Choose a current in-range time.`,
      );
    const state: State = stateAt(
      performance === undefined ? t : Math.max(0, t - performance.startOffset),
    );
    const sampled: ReturnType<SampleObjects> = sampleObjects(t);
    const translation: number[] | undefined =
    sampled[translationPlace]?.value;
    const rotation: number[] | undefined =
    sampled[rotationPlace]?.value;
    const scale: number[] | undefined =
    sampled[scalePlace]?.value;
    const nodeTransform: IAutoMovieTransform = {
    translation:
      translation === undefined
        ? node.transform.translation
        : {
            x: translation[0]!,
            y: translation[1]!,
            z: translation[2]!,
          },
    rotation:
      rotation === undefined
        ? node.transform.rotation
        : {
            x: rotation[0]!,
            y: rotation[1]!,
            z: rotation[2]!,
            w: rotation[3]!,
          },
    scale:
      scale === undefined
        ? node.transform.scale
        : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
    };
    return resolve(state, nodeTransform);
  }
  return { sample, held: motionId === null };
}

function actorPosition(
  root: IAutoMovieTransform | null,
  nodeTransform: IAutoMovieTransform,
): IAutoMovieVector3 {
  return root === null
    ? nodeTransform.translation
    : AutoMovieEngineBeat.placeTransformedPoint(nodeTransform, root.translation);
}

function prepareObjects(
  compiled: IAutoMovieCompiledShotSource,
): AutoMovieEngineSequence.ISampleClipSequence {
  try {
    return AutoMovieEngineSequence.prepareSampleClipSequence(
      compiled.shot.objectMotions,
    );
  } catch (error) {
    return {
      keys: [],
      sample: (): never => {
        throw error;
      },
    };
  }
}

function preparePositions(
  compiled: IAutoMovieCompiledShotSource,
  actors: readonly string[],
): (t: number) => IAutoMovieVector3[] {
  if (actors.length === 0) return () => [];
  const objects: AutoMovieEngineSequence.ISampleClipSequence = prepareObjects(
    compiled,
  );
  const reads: IPreparedSelector["sample"][] = actors.map((actor) =>
    prepareOrRefuse(() => {
      const node = compiled.scene.nodes.find((item) => item.id === actor);
      if (node === undefined)
        throw new Error(`Actor "${actor}" does not exist in shot "${compiled.shot.id}" in current compiled scenes. Compile the owning shot or correct the selector.`);
      return prepareActorSample(
        requireModel(compiled, node),
        objects,
        AutoMovieEngineMotionSampling.prepareSampleRoot,
        (): IAutoMovieTransform | null => node.pose?.root ?? null,
        actorPosition,
      ).sample;
    }),
  );
  return (t: number): IAutoMovieVector3[] => {
    const channels: SampleObjects = readChannels(objects, t);
    return reads.map((read) => read(t, channels));
  };
}

function readChannels(objects: AutoMovieEngineSequence.ISampleClipSequence, t: number): SampleObjects {
  let channels: ReturnType<SampleObjects> | undefined;
  return (): ReturnType<SampleObjects> => {
    channels ??= objects.sample(t);
    return channels;
  };
}

function prepareActorPose(
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  actor: string,
  shotId: string | undefined,
): (t: number) => Record<string, number | string | boolean> {
  const found: IAutoMovieGeometryActorReader.ICompiledActor = findCompiledActor(
    shots,
    actor,
    shotId,
  );
  const reading: IPreparedActorSpatial = prepareActorSpatial(found);
  return (t: number): Record<string, number | string | boolean> => {
    const spatial: IAutoMovieGeometryActorReader.ISpatialSample = reading.sample(
      t,
    );
    return {
      shot: found.compiled.shot.id,
      actor,
      held: reading.held,
      rootX: spatial.position.x,
      rootY: spatial.position.y,
      rootZ: spatial.position.z,
      jointCount: spatial.pose.joints.length,
    };
  };
}

function prepareOrRefuse<Args extends unknown[], Value>(
  prepare: () => (...args: Args) => Value,
): (...args: Args) => Value {
  try {
    return prepare();
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

type SampleObjects = (t: number) => readonly (IAutoMovieSampledChannel | undefined)[];

interface IPreparedSelector {
  sample: (t: number, channels?: SampleObjects) => IAutoMovieVector3;
  objects?: AutoMovieEngineSequence.ISampleClipSequence;
}

interface IShotObjects {
  compiled: IAutoMovieCompiledShotSource;
  objects: AutoMovieEngineSequence.ISampleClipSequence;
}

interface IPreparedActorSpatial {
  sample: (t: number, sampleObjects?: SampleObjects) => IAutoMovieGeometryActorReader.ISpatialSample;
  held: boolean;
}
