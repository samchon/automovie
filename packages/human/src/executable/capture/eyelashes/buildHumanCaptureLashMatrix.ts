import type {
  IAutoMovieCaptureInstant,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import { AutoMovieRenderSceneMotion } from "@automovie/render";
import * as THREE from "three";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureSamples } from "../IHumanCaptureSamples";
import { prepareHumanCaptureCamera } from "../prepareHumanCaptureCamera";
import { prepareHumanCaptureSamples } from "../prepareHumanCaptureSamples";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import { requireHumanCaptureJoint } from "../requireHumanCaptureJoint";
import type { IHumanLashFrame } from "./IHumanLashFrame";
import type { IHumanLashMeasurement } from "./IHumanLashMeasurement";
import type { IHumanLashMount } from "./IHumanLashMount";
import type { IHumanLashObstacle } from "./IHumanLashObstacle";
import { listHumanLashFrames } from "./listHumanLashFrames";
import { prepareHumanLashInspection } from "./prepareHumanLashInspection";
import { prepareHumanLashMount } from "./prepareHumanLashMount";

/**
 * Compare authored lashes on one prepared shape with its own private render
 * template, and measure every drawn side on the skin it is drawn on.
 *
 * Each seek logs `human.lash.stage` when the pair or representation changes
 * and one `human.lash.measure` line per drawn side, against the posed lids
 * and the posed globe of that side.
 */
export function buildHumanCaptureLashMatrix(
  input: IHumanCaptureFigure,
  readSource: ReturnType<typeof prepareHumanDrawSource> = prepareHumanDrawSource(),
): IHumanCaptureActionScene {
  const { prepared, instance, root, scene, camera }: IHumanCaptureFigure = input;
  const eyes: Record<"left" | "right", THREE.Object3D> = {
    left: requireHumanCaptureJoint(instance.model.bones, "leftEye"),
    right: requireHumanCaptureJoint(instance.model.bones, "rightEye"),
  };
  const drawnBody: THREE.Object3D | undefined = instance.model.parts.get(
    "body",
  );
  if (drawnBody === undefined)
    throw new Error("Human capture cannot frame a missing body.");
  const body: THREE.Object3D = drawnBody;
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(
    camera,
  );
  const frames: IHumanLashFrame[] = listHumanLashFrames(prepared.skeleton.id);
  const { samples, weights }: IHumanCaptureSamples = prepareHumanCaptureSamples(
    prepared,
    [
      ...new Set(frames.map((frame: IHumanLashFrame): IHumanCaptureAction => frame.action)),
    ],
  );
  const mount: IHumanLashMount = prepareHumanLashMount(
    prepared,
    instance,
    readSource,
  );
  const measure: ReturnType<typeof prepareHumanLashInspection> = prepareHumanLashInspection(
    prepared,
  );
  const fps: number = 10;
  // The head overview distance; nearer cells narrow the lens from it.
  const overview: number = 0.55;
  const aim: THREE.Vector3 = new THREE.Vector3();
  const other: THREE.Vector3 = new THREE.Vector3();
  let placed: IHumanCaptureAction | undefined;
  let applied: [IHumanLashFrame["lashPair"], IHumanLashFrame["representation"]] | undefined;
  return {
    scene, camera, frames, samples, fps,
    width: input.raster, height: input.raster,
    durationSeconds: frames.length / fps,
    instants: frames.map((
      frame: IHumanLashFrame,
      index: number,
    ): IAutoMovieCaptureInstant => ({
      seconds: index / fps,
      label: [frame.name, frame.representation, frame.action.name, frame.view.name, frame.aim, frame.distance].join(" | "),
    })),
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(0, Math.min(frames.length - 1, Math.round(seconds * fps)));
      const { lashPair, representation, action, view, aim: target, distance }: IHumanLashFrame = frames[index]!;
      if (
        applied === undefined || applied[0] !== lashPair || applied[1] !== representation
      ) {
        const start: number = performance.now();
        const outcome: IHumanLashOutcome = mount.apply(lashPair, representation);
        applied = [lashPair, representation];
        console.info("human.lash.stage " + JSON.stringify({
          frame: index, representation,
          pair: lashPair === undefined ? null : [lashPair.left.length, lashPair.right.length, lashPair.left.color],
          setDetails: outcome.value.map((
            set: IHumanLashSet,
          ): [string, number, number] =>
            [set.side, set.rows[0].roots.length, set.rows[1].roots.length]),
          diagnostics: outcome.success ? [] : outcome.diagnostics,
          ...mount.profile,
          milliseconds: performance.now() - start,
        }));
      }
      if (placed !== action) {
        const sample: IAutoMovieMotionSample = samples.get(action)!;
        AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weights.get(action)!);
        instance.applyPose(sample.pose);
        root.updateMatrixWorld(true);
        placed = action;
      }
      mount.update();
      for (const side of ["left", "right"] as const) {
        const drawn: IHumanLashMount.IDrawn | undefined = mount.read(side);
        if (drawn === undefined) continue;
        const result: IHumanLashMeasurement =
          measure(drawn.set, mount.positions, drawn.shafts, globe(side));
        console.info("human.lash.measure " + JSON.stringify({ frame: index, ...result }));
      }
      if (target === "both")
        eyes.left.getWorldPosition(aim).add(eyes.right.getWorldPosition(other)).multiplyScalar(0.5);
      else eyes[target].getWorldPosition(aim);
      place(aim, distance, view, overview);
    },
    dispose: (): void => {
      try {
        mount.dispose();
      } finally {
        input.dispose();
      }
    },
  };

  /** The drawn globe of one side in the body's frame, or undefined without one. */
  function globe(side: "left" | "right"): IHumanLashObstacle | undefined {
    const eye: IAutoMovieHumanPreparedSkinEye | undefined = prepared.eyeMeshes.find(
      (entry: IAutoMovieHumanPreparedSkinEye): boolean => entry.bone === `${side}Eye`,
    );
    const part: THREE.Object3D | undefined = eye === undefined
      ? undefined
      : instance.model.parts.get(eye.name);
    if (!(part instanceof THREE.Mesh)) return undefined;
    const geometry: THREE.BufferGeometry = part.geometry;
    const index: THREE.BufferAttribute | null = geometry.index;
    if (index === null) return undefined;
    const count: number = geometry.getAttribute("position").count;
    const positions: Float64Array = new Float64Array(3 * count);
    const point: THREE.Vector3 = new THREE.Vector3();
    for (let i: number = 0; i < count; ++i) {
      body.worldToLocal(part.localToWorld(part.getVertexPosition(i, point)));
      positions[3 * i] = point.x;
      positions[3 * i + 1] = point.y;
      positions[3 * i + 2] = point.z;
    }
    return { positions, indices: index.array };
  }
}
