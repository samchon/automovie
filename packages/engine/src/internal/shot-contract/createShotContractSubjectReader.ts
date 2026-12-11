import {
  IAutoMovieCompiledFormation,
  IAutoMovieModel,
  IAutoMovieSceneNode,
  IAutoMovieShotPerformance,
  IAutoMovieShotPredicateJointAngle,
  IAutoMovieShotSpatialSelector,
  IAutoMovieSkeleton,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWorldLandmark,
  type IAutoMovieRealizeShotContractProps,
  type IAutoMovieSampledFormationMotion,
  type IAutoMovieShotContractSubjectReader,
} from "@automovie/interface";

import { AutoMovieEngineBeat } from "../../film/AutoMovieEngineBeat";
import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import type { IPreparedClipSequence } from "../keyframes/clip-playback/IPreparedClipSequence";
import { prepareClipSequence } from "../keyframes/clip-playback/prepareClipSequence";
import { prepareProjectClipSequence } from "../keyframes/clip-playback/prepareProjectClipSequence";
import type { ICameraSubjectReading } from "./ICameraSubjectReading";
import { IDENTITY_SCALE } from "./IDENTITY_SCALE";
import type { IMotionReading } from "./IMotionReading";
import type { INodeReading } from "./INodeReading";
import type { SampleObjects } from "./SampleObjects";

/**
 * Build the subject reader one {@link realizeShotContract} call grades
 * through.
 *
 * The compiled scene nodes, models, formations, shot performances, motions
 * and world landmarks are resolved by id, keeping the first record
 * of a repeated id. The reader prepares skeletal clips and locates each node's
 * object-motion channels once. Model-space and member extents are retained
 * because the grade asks for them at each camera sample. The
 * caller must keep compiled artifacts, world landmarks and fallback rig
 * lookup answers stable for this one grading call. This reader is not a live
 * view across edits; changed inputs require a new reader.
 *
 * @param props The grading inputs; read, never mutated.
 * @returns A reader over `props` that holds its prepared actor readers.
 */
export function createShotContractSubjectReader(
  props: IAutoMovieRealizeShotContractProps,
): IAutoMovieShotContractSubjectReader {
  const compiled: IAutoMovieRealizeShotContractProps["compiled"] =
    props.compiled;
  const models: readonly IAutoMovieModel[] = compiled.models ?? [];
  const formations: readonly IAutoMovieCompiledFormation[] = compiled.formations ?? [];
  const performances: readonly IAutoMovieShotPerformance[] = compiled.shot.performances;
  const landmarks: readonly IAutoMovieWorldLandmark[] = props.world?.landmarks ?? [];

  const objects: {
    keys: readonly string[];
    project: (places: readonly number[]) => (t: number) => (number[] | undefined)[];
  } = prepareObjects();

  // Every object track is admitted here, whichever channels the subjects
  // later request, so the first refusal does not depend on the subject.
  function prepareObjects(): typeof objects {
    try {
      const sequence: IPreparedClipSequence = prepareClipSequence(
        compiled.shot.objectMotions,
      );
      return {
        keys: sequence.keys,
        project: (places) => prepareProjectClipSequence(sequence, places),
      };
    } catch (error) {
      return {
        keys: [],
        project: () => (): never => {
          // A malformed object track is reported by the subject that needs it.
          throw error;
        },
      };
    }
  }
  const requestedMotions: Set<string> = new Set();
  const sceneNodes: INodeReading[] = compiled.scene.nodes.map(
    (node): INodeReading => {
      const performance: IAutoMovieShotPerformance | undefined = performances.find(
        (entry) => entry.node === node.id,
      );
      const motion: string | null =
        performance === undefined ? node.motion : performance.motion;
      if (motion !== null) requestedMotions.add(motion);
      const channelPlace = (path: "translation" | "rotation" | "scale"): number =>
        objects.keys.indexOf(
          AutoMovieEngineResolve.channelKey({
            kind: "node",
            node: node.id,
            path,
          }),
        );
      return {
        node,
        motion,
        startOffset: performance?.startOffset,
        translation: channelPlace("translation"),
        rotation: channelPlace("rotation"),
        scale: channelPlace("scale"),
      };
    },
  );
  const motions: Map<string, IMotionReading> = new Map();
  if (requestedMotions.size !== 0)
    for (const motion of compiled.motions) {
      const id: string = motion.id;
      if (!requestedMotions.delete(id)) continue;
      motions.set(id, {
        motion,
        rootAt: prepareOrRefuse(() =>
          AutoMovieEngineMotionSampling.prepareSampleRoot(motion),
        ),
      });
      if (requestedMotions.size === 0) break;
    }

  function skeleton(node: IAutoMovieSceneNode): IAutoMovieSkeleton | null {
    return skeletonOf(
      node,
      models.find((entry) => entry.id === node.model),
    );
  }

  function skeletonOf(
    node: IAutoMovieSceneNode,
    model: IAutoMovieModel | undefined,
  ): IAutoMovieSkeleton | null {
    return model === undefined
      ? (props.skeleton?.(node.id) ?? null)
      : model.skeleton;
  }

  function prepareJointAngle(
    actor: string,
    bone: IAutoMovieShotPredicateJointAngle["bone"],
    axis: IAutoMovieShotPredicateJointAngle["axis"],
  ): (t: number) => number {
    const entry: INodeReading | undefined = sceneNodes.find(
      (item) => item.node.id === actor,
    );
    if (entry === undefined) throw new Error(`node "${actor}" is absent`);
    const rig: IAutoMovieSkeleton | null = skeleton(entry.node);
    if (rig === null || !rig.bones.some((item) => item.bone === bone))
      throw new Error(`node "${actor}" has no bone "${bone}"`);
    if (entry.motion === null) {
      const held: number = entry.node.pose?.joints.find((joint) => joint.bone === bone)?.[axis] ?? 0;
      return () => held;
    }
    const motion: IMotionReading | undefined = motions.get(entry.motion);
    if (motion === undefined) throw new Error(`motion "${entry.motion}" is absent`);
    const angle: (t: number) => number = AutoMovieEngineMotionSampling.prepareSampleJointAngle(
      motion.motion,
      bone,
      axis,
    );
    const offset: number | undefined = entry.startOffset;
    return offset === undefined ? angle : (t) => angle(Math.max(0, t - offset));
  }

  function prepareNodeRoot(entry: INodeReading): (t: number) => IAutoMovieTransform | null {
    const motionId: string | null = entry.motion;
    if (motionId === null) {
      const held: IAutoMovieTransform | null = entry.node.pose?.root ?? null;
      return () => held;
    }
    const motion: IMotionReading | undefined = motions.get(motionId);
    if (motion === undefined) throw new Error(`motion "${motionId}" is absent`);
    const offset: number | undefined = entry.startOffset;
    return offset === undefined
      ? motion.rootAt
      : (t: number): IAutoMovieTransform | null =>
          motion.rootAt(Math.max(0, t - offset));
  }

  function prepareNodeTransform(actor: string) {
    const entry: INodeReading | undefined = sceneNodes.find(
      (item) => item.node.id === actor,
    );
    if (entry === undefined) throw new Error(`node "${actor}" is absent`);
    return preparePlacedNode(entry, skeleton(entry.node));
  }

  function preparePlacedNode(
    entry: INodeReading,
    rig: IAutoMovieSkeleton | null,
  ): (t: number, sampleObjects?: SampleObjects) => IAutoMovieTransform {
    const node: IAutoMovieSceneNode = entry.node;
    const rootAt: (t: number) => IAutoMovieTransform | null = rig === null
      ? (): null => null
      : prepareNodeRoot(entry);
    const own: SampleObjects = prepareSampleObjects([entry]);
    return (t: number, sampleObjects: SampleObjects = own): IAutoMovieTransform => {
      const root: IAutoMovieTransform | null = rootAt(t);
      const channels: (place: number) => number[] | undefined = sampleObjects(
        t,
      );
      const translation: number[] | undefined = channels(entry.translation);
      const rotation: number[] | undefined = channels(entry.rotation);
      const scale: number[] | undefined = channels(entry.scale);
      const placed: IAutoMovieTransform = {
      translation:
        translation === undefined
          ? node.transform.translation
          : { x: translation[0]!, y: translation[1]!, z: translation[2]! },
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
      return root === null
        ? placed
        : AutoMovieEngineBeat.foldRoot(placed, {
            ...root,
            scale: IDENTITY_SCALE,
          });
    };
  }

  function prepareSpatial(
    selector: IAutoMovieShotSpatialSelector,
  ): (t: number, sampleObjects?: SampleObjects) => IAutoMovieVector3 {
    if (selector.kind === "point") return () => selector.position;
    if (selector.kind === "landmark") {
      const landmark: IAutoMovieWorldLandmark | undefined = landmarks.find(
        (item) => item.id === selector.id,
      );
      if (landmark === undefined)
        throw new Error(`landmark "${selector.id}" is absent`);
      return () => landmark.position;
    }
    if (selector.kind === "node") {
      const transform: ReturnType<typeof prepareNodeTransform> = prepareNodeTransform(
        selector.id,
      );
      return (t: number, sampleObjects?: SampleObjects): IAutoMovieVector3 => transform(
        t,
        sampleObjects,
      ).translation;
    }
    const formation: IAutoMovieCompiledFormation | undefined = formations.find(
      (item) => item.id === selector.id,
    );
    if (formation === undefined)
      throw new Error(`formation "${selector.id}" has no slots`);
    const motion: (t: number) => IAutoMovieSampledFormationMotion =
      AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
        compiled.formationMotions ?? [],
        formation.id,
      );
    const point = prepareFormationPoint(formation);
    return (t: number): IAutoMovieVector3 => point(motion(t));
  }

  function prepareSpatialPair(
    from: IAutoMovieShotSpatialSelector,
    to: IAutoMovieShotSpatialSelector,
  ): (t: number) => [IAutoMovieVector3, IAutoMovieVector3] {
    const readFrom = prepareOrRefuse(() => prepareSpatial(from));
    const readTo = prepareOrRefuse(() => prepareSpatial(to));
    const needsObjects: boolean = from.kind === "node" || to.kind === "node";
    const read: SampleObjects = prepareSampleObjects(
      sceneNodes.filter(
        (item) =>
          (from.kind === "node" && item.node.id === from.id) ||
          (to.kind === "node" && item.node.id === to.id),
      ),
    );
    return (t: number): [IAutoMovieVector3, IAutoMovieVector3] => {
      const channels: SampleObjects | undefined = needsObjects
        ? readSceneChannels(read, t)
        : undefined;
      return [readFrom(t, channels), readTo(t, channels)];
    };
  }

  function prepareFormationPoint(formation: IAutoMovieCompiledFormation) {
    return AutoMovieEnginePopulationFormation.prepareTransformFormationPoint(
      formation.centroid,
      formation.anchor,
      formation.facingDeg,
    );
  }

  // Project only the channel places of `entries`, each place once, so a
  // subject group evaluates the tracks it reads and no others (#4699).
  function prepareSampleObjects(entries: readonly INodeReading[]): SampleObjects {
    const places: number[] = [];
    const slots: Map<number, number> = new Map();
    for (const entry of entries)
      for (const place of [entry.translation, entry.rotation, entry.scale])
        if (place !== -1 && !slots.has(place))
          slots.set(place, places.push(place) - 1);
    const project: (t: number) => (number[] | undefined)[] =
      objects.project(places);
    return (t: number): ((place: number) => number[] | undefined) => {
      const values: (number[] | undefined)[] = project(t);
      return (place: number): number[] | undefined => {
        const slot: number | undefined = slots.get(place);
        return slot === undefined ? undefined : values[slot];
      };
    };
  }

  // One frame of a group reads its projection at most once, and only when a
  // subject of that frame is placed.
  function readSceneChannels(read: SampleObjects, t: number): SampleObjects {
    let channels: ReturnType<SampleObjects> | undefined;
    return (): ReturnType<SampleObjects> => {
      channels ??= read(t);
      return channels;
    };
  }

  function nodeExtent(
    model: IAutoMovieModel | undefined,
    rig: IAutoMovieSkeleton | null,
  ): IAutoMovieSubjectBox {
    // A rig span and the stand-in height are both measured from the
    // placement itself: neither states a floor or a width, so neither may
    // invent one.
    return AutoMovieEngineFraming.nodeSubjectExtent(
      model === undefined
        ? null
        : AutoMovieEngineFraming.computeModelRestExtent(model),
      rig === null ? null : AutoMovieEngineFraming.computeRestHeight(rig),
    );
  }

  function prepareCameraSubjects(
    subjects: readonly string[],
  ): ReturnType<IAutoMovieShotContractSubjectReader["prepareCameraSubjects"]> {
    const readingsById: Map<string, ICameraSubjectReading> = new Map();
    const prepared: ICameraSubjectReading[] = subjects.map((id: string): ICameraSubjectReading => {
      const existing: ICameraSubjectReading | undefined = readingsById.get(id);
      if (existing !== undefined) return existing;
      const subject: ICameraSubjectReading = prepareCameraSubject(id);
      readingsById.set(id, subject);
      return subject;
    });
    const nodes: INodeReading[] = prepared.flatMap((subject) => subject.nodes);
    const read: SampleObjects = prepareSampleObjects(nodes);
    const needsObjects: boolean = nodes.length !== 0;
    return (t: number): readonly (() => () => IAutoMovieSubjectBox)[] => {
      const frameChannels: SampleObjects | undefined = needsObjects
        ? readSceneChannels(read, t)
        : undefined;
      return prepared.map(
        (subject: ICameraSubjectReading) => (): (() => IAutoMovieSubjectBox) =>
          subject.placement(t, frameChannels),
      );
    };
  }

  function prepareCameraSubject(id: string): ICameraSubjectReading {
    if (props.formations.has(id)) {
      const formation: IAutoMovieCompiledFormation | undefined = formations.find(
        (item) => item.id === id,
      );
      if (formation === undefined)
        return { nodes: [], placement: () => { throw new Error(`formation "${id}" has no slots`); } };
      const motion = prepareOrRefuse(() =>
        AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
          compiled.formationMotions ?? [],
          formation.id,
        ),
      );
      const box = prepareOrRefuse(() =>
        AutoMovieEngineFraming.prepareFormationSubjectBox(
          formation,
          AutoMovieEngineFraming.formationMemberExtent(
            formation,
            compiled.models,
          ),
        ),
      );
      const point = prepareOrRefuse(() => prepareFormationPoint(formation));
      return {
        nodes: [],
        placement: (t) => {
          const placed: IAutoMovieSampledFormationMotion = motion(t);
          point(placed);
          const boxTime: number = Math.max(0, t);
          return () => box(Object.is(t, boxTime) ? placed : motion(boxTime));
        },
      };
    }
    const entry: INodeReading | undefined = sceneNodes.find(
      (item) => item.node.id === id,
    );
    if (entry === undefined)
      return { nodes: [], placement: () => { throw new Error(`node "${id}" is absent`); } };
    const readIdentity = prepareOrRefuse(() => {
      const model = models.find((item) => item.id === entry.node.model);
      const rig = skeletonOf(entry.node, model);
      return () => ({ model, rig });
    });
    const placement = prepareOrRefuse(() =>
      preparePlacedNode(entry, readIdentity().rig),
    );
    const extent = prepareOrRefuse(() => {
      const { model, rig } = readIdentity();
      const value: IAutoMovieSubjectBox = nodeExtent(model, rig);
      return () => value;
    });
    return {
      nodes: [entry],
      placement: (t, channels) => {
        const transform: IAutoMovieTransform = placement(t, channels);
        return () => AutoMovieEngineFraming.nodeSubjectBox(transform, extent());
      },
    };
  }

  return {
    node: (id: string): IAutoMovieSceneNode | undefined => sceneNodes.find((item) => item.node.id === id)?.node,
    formation: (id: string): IAutoMovieCompiledFormation | undefined =>
      formations.find((item) => item.id === id),
    performance: (node: string): IAutoMovieShotPerformance | undefined =>
      performances.find((item) => item.node === node),
    skeleton,
    prepareJointAngle,
    prepareSpatial,
    prepareSpatialPair,
    prepareCameraSubjects,
  };
}

function prepareOrRefuse<Args extends unknown[], Result>(
  prepare: () => (...args: Args) => Result,
): (...args: Args) => Result {
  try {
    return prepare();
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
