import { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieGeometryAffordanceMarks, AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneMotion,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import * as THREE from "three";

import { archetypeCaptureCatalog } from "./internal/archetypeCaptureCatalog";
import type { ArchetypeCaptureSubjectFactory } from "./internal/capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureMember } from "./internal/capture-subjects/IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./internal/capture-subjects/IArchetypeCaptureSubject";
import { environmentCaptureSubjects } from "./internal/environmentCaptureSubjects";

/**
 * The archetypes as the subjects a draw-only page offers, for `automovie
 * capture --module src/executable/subjects.ts` and the inspector: every subject
 * of `archetypeCaptureCatalog` and the compiled places of
 * `environmentCaptureSubjects`, by name.
 *
 * Each subject of the catalog holds one archetype, or a broken one and its
 * pieces, each built by `render`'s `buildModel` with its parts named by their ids
 * under an object named after the member inside the group `set`. Several are set
 * along a diagonal 0.15 of the largest member's diagonal apart so that a front
 * and a side view each show every member apart. They stand on a light background under an ambient light and one key
 * light, over a floor grid named `ground` whose cell is the length of 1, 2.5 or
 * 5 times a power of ten metres nearest an eighth of that diagonal, so a bee's
 * cells are millimetres and an aircraft's metres. Its affordances are marks of
 * the kinds `affordance/<kind>` from `AutoMovieGeometryAffordanceMarks`, so `--marks
 * affordance/*` draws every contact frame and extent over the model. Every
 * subject is a still of one frame. The delivery camera stands three-quarters to
 * the front; the instrument's named views, fitted to what is drawn, are how it
 * is read. The props are not read.
 *
 * ```powershell
 * pnpm capture --subject seat-office-rest --views "three-quarter;right@ortho" --marks "affordance/*"
 * ```
 */
export function subjects(): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  return {
    ...environmentCaptureSubjects(),
    ...Object.fromEntries(
      Object.entries(archetypeCaptureCatalog()).map(
        ([name, create]: [string, ArchetypeCaptureSubjectFactory]): [
          string,
          IAutoMovieRenderDrawSubject,
        ] => [
          name,
          {
            create: async (): Promise<IAutoMovieRenderDrawScene> => {
              const subject: IArchetypeCaptureSubject = capture(create);
              return build(
                name,
                subject,
                // Moved joints can bring parts together, which a model at rest shows by itself.
                subject.members.some(({ pose }) => pose !== undefined)
                  ? await AutoMoviePhysicsPhysicalGeometry.prepare()
                  : undefined,
              );
            },
          },
        ],
      ),
    ),
  };
}

/**
 * Release the selected model session once the scene and pose are detached. What is
 * wrong with a model is told on the console, and the model is drawn all the same.
 */
function capture(create: ArchetypeCaptureSubjectFactory): IArchetypeCaptureSubject {
  const compiler: AutoMovieCompilerModel = new AutoMovieCompilerModel();
  try {
    const subject: IArchetypeCaptureSubject = create(compiler);
    for (const fault of subject.faults) console.warn(fault);
    return subject;
  } finally {
    compiler.close();
  }
}

/*
 * Width and height of every picture drawn, pixels: square, because an archetype
 * is read from all sides.
 */
const RASTER: number = 960;

/*
 * Floor grid cells per diagonal of the largest member: the cell, a scale to
 * judge heights against, is the length of 1, 2.5 or 5 times a power of ten
 * metres nearest that share, so a bee and an aircraft both read against a
 * handful of cells whose length is named at a glance.
 */
const GRID_CELLS: number = 8;

/*
 * Gap between neighbouring members along X and along Z, as a share of the
 * largest member's diagonal, so members of any size stand apart alike: about
 * 0.35 m beside a sofa, the furniture's spacing before the share.
 */
const GAP: number = 0.15;

/*
 * Margin the floor keeps round everything drawn, as a share of the largest
 * member's diagonal.
 */
const MARGIN: number = 0.05;

/*
 * Vertical field of view of the delivery camera, degrees, which is the
 * horizontal one too because the picture is square.
 */
const FIELD_OF_VIEW: number = 35;

/*
 * Distance of the delivery camera over the one at which the sphere round
 * everything drawn just touches the picture's edges.
 */
const FRAMING: number = 1.1;

/*
 * Frames per second of the one frame a still lasts.
 */
const FPS: number = 30;

/*
 * Build one subject's scene.
 */
function build(
  name: string,
  entry: IArchetypeCaptureSubject,
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries | undefined,
): IAutoMovieRenderDrawScene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  const ambient: THREE.AmbientLight = new THREE.AmbientLight(0xffffff, 0.75);
  scene.add(ambient);
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1.5, 3, 2.5);
  scene.add(key, key.target);

  // Every member hangs under one group, so a sweep over `set/*` draws each alone.
  const set: THREE.Group = new THREE.Group();
  set.name = "set";
  scene.add(set);

  // Each member's bounds, and the largest diagonal, which scales the gap, the margin and the grid.
  const current = entry.members.map(buildCaptureMember);
  const boxes = current.map(({ object }) => new THREE.Box3().setFromObject(object));
  const scale: number = Math.max(
    0,
    ...boxes.map((box: THREE.Box3): number =>
      box.getSize(new THREE.Vector3()).length(),
    ),
  );
  if (scale <= 0)
    throw new Error("A capture subject draws nothing to lay out and frame.");

  // Members stand along a diagonal, each clear of the others along both X and Z, so a front and a side view each show every member apart.
  const offsets: IBuildOffset[] = [];
  let cursor: number = 0;
  let depth: number = 0;
  for (const box of boxes) {
    offsets.push(
      entry.members.length === 1
        ? { x: 0, z: 0 }
        : { x: cursor - box.min.x, z: depth - box.min.z },
    );
    cursor += box.max.x - box.min.x + GAP * scale;
    depth += box.max.z - box.min.z + GAP * scale;
  }

  const marks: IAutoMovieMark[] = [];
  entry.members.forEach(
    (member: IArchetypeCaptureMember, index: number): void => {
      const placement: IAutoMovieTransform = {
        translation: {
          x: offsets[index]!.x,
          y: 0,
          z: offsets[index]!.z,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const built = current[index]!;
      built.object.name = member.name;
      built.object.position.set(
        placement.translation.x,
        placement.translation.y,
        placement.translation.z,
      );
      built.object.updateMatrixWorld(true);
      set.add(built.object);
      set.updateMatrixWorld(true);
      marks.push(
        ...AutoMovieGeometryAffordanceMarks.of({
          path: `set/${member.name}`,
          affordances: member.affordances,
          placement,
          bounds: boxes[index]!,
        }),
      );
    },
  );

  // The floor under everything drawn, and the delivery camera framing it.
  const extent: THREE.Box3 = new THREE.Box3();
  for (const built of current) extent.expandByObject(built.object);
  extent.expandByPoint(new THREE.Vector3(extent.min.x, 0, extent.min.z));
  extent.expandByScalar(MARGIN * scale);
  const cell: number = roundLength(scale / GRID_CELLS);
  const lines: number[] = [];
  for (
    let k: number = Math.ceil(extent.min.x / cell);
    k * cell <= extent.max.x;
    k++
  )
    lines.push(k * cell, 0, extent.min.z, k * cell, 0, extent.max.z);
  for (
    let k: number = Math.ceil(extent.min.z / cell);
    k * cell <= extent.max.z;
    k++
  )
    lines.push(extent.min.x, 0, k * cell, extent.max.x, 0, k * cell);
  const grid: THREE.LineSegments = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(lines, 3),
    ),
    new THREE.LineBasicMaterial({ color: 0xc3c8d0 }),
  );
  grid.name = "ground";
  scene.add(grid);

  const centre: THREE.Vector3 = extent.getCenter(new THREE.Vector3());
  const radius: number = extent.getSize(new THREE.Vector3()).length() / 2;
  const distance: number =
    (FRAMING * radius) /
    Math.sin(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    FIELD_OF_VIEW,
    1,
    radius / 50,
    radius * 20,
  );
  camera.position
    .copy(centre)
    .add(
      new THREE.Vector3(0.6, 0.45, 1).normalize().multiplyScalar(distance),
    );
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / FPS,
    fps: FPS,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => marks,
    ...(geometry === undefined ? {} : {
      inspectPlaced: (
        sample: IAutoMovieRenderDrawScene.IPlacedSample,
      ): IAutoMovieInspectionDiagnostics => ({
        scope: name,
        time: sample.time,
        ...AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: sample.time,
          layers: [{ id: name, root: set, localSeconds: sample.time.filmTime, required: true }],
          geometry,
          refinement: "region",
          // A subject holds one model, so every pair of its parts is compared,
          // including the normal renderer obligations for articulated parts.
          limits: {
            comparisons: Infinity,
            posedVertices: Infinity,
            surfaceTriangles: Infinity,
            sweptCells: 0,
          },
        }),
      }),
    }),
    seek: async (): Promise<void> => {},
    dispose: (): void => {
      for (const built of current) release(built);
      grid.geometry.dispose();
      for (const material of [grid.material].flat()) material.dispose();
    },
  };
}

/** Draw a fixed member with its collision assembly bound before posing. */
function buildCaptureMember(
  { scene, pose }: IArchetypeCaptureMember,
): IAutoMovieRenderModelObject {
  if (pose !== undefined && (
    pose.parts.length !== scene.parts.length ||
    pose.parts.some((part, index) =>
      part.id !== scene.parts[index]!.id ||
      part.geometry !== scene.parts[index]!.geometry,
    )
  ))
    throw new Error("Placed capture requires fixed geometry across articulation");
  const built = AutoMovieRenderSceneLayout.buildModel(scene);
  if (pose !== undefined) {
    for (const part of pose.parts)
      if (part.transform !== null)
        AutoMovieRenderSceneMotion.applyTransform(built.parts.get(part.id)!, part.transform);
    built.object.updateMatrixWorld(true);
  }
  return built;
}

/*
 * The length of 1, 2.5 or 5 times a power of ten metres nearest a positive
 * length on a logarithmic scale.
 */
function roundLength(length: number): number {
  const decade: number = AutoMovieGeometryMath.pow(10, Math.floor(Math.log10(length)));
  return [1, 2.5, 5, 10]
    .map((step: number): number => step * decade)
    .reduce(
      (best: number, candidate: number): number =>
        Math.abs(Math.log(candidate / length)) <
        Math.abs(Math.log(best / length))
          ? candidate
          : best,
    );
}

/*
 * Take a built model out of its parent and release its geometry and materials.
 */
function release(built: IAutoMovieRenderModelObject): void {
  built.object.removeFromParent();
  built.object.traverse((object: THREE.Object3D): void => {
    // three's literal class flag tells a mesh, whose resources are its own.
    if (!AutoMovieRenderThreeKind.isMesh(object)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) material.dispose();
  });
}

interface IBuildOffset {
  x: number;
  z: number;
}
