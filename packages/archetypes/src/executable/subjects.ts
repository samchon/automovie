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
 * Each subject of the catalog holds one or several archetypes, each built by
 * `render`'s `buildModel` with its parts named by their ids under an object named
 * after the member inside the group `set`, several set along a diagonal 0.15 of the
 * largest member's diagonal apart so that a front and a side view each show
 * every member apart, on a light background under an ambient light and one key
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
 * pnpm capture --subject seats --views "three-quarter@focus=set/seat-office;right@ortho@focus=set/seat-office" --marks "affordance/*"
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
            create: async (): Promise<IAutoMovieRenderDrawScene> => build(
              name,
              capture(create),
              ENTITY_INSPECTION_SUBJECTS.has(name)
                ? await AutoMoviePhysicsPhysicalGeometry.prepare()
                : undefined,
            ),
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

/** The stock rest and articulation pairs whose acceptance includes collision. */
const ENTITY_INSPECTION_SUBJECTS: ReadonlySet<string> = new Set([
  "aircraft",
  "bird",
  "fish",
  "flower",
  "grass",
  "helicopter",
  "insect",
  "shrub",
  "snake",
]);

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
 * Maximum affordance mark arrow length, metres, matching the geometry default.
 */
const LONGEST_MARK_ARROW: number = 0.12;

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
  const arrows: number[] = [];
  let cursor: number = 0;
  let depth: number = 0;
  for (const box of boxes) {
    offsets.push(
      entry.members.length === 1
        ? { x: 0, z: 0 }
        : { x: cursor - box.min.x, z: depth - box.min.z },
    );
    arrows.push(
      Math.max(
        0.015,
        Math.min(
          LONGEST_MARK_ARROW,
          0.35 * box.getSize(new THREE.Vector3()).length(),
        ),
      ),
    );
    cursor += box.max.x - box.min.x + GAP * scale;
    depth += box.max.z - box.min.z + GAP * scale;
  }

  const marks: IAutoMovieMark[] = [];
  entry.members.forEach(
    (member: IArchetypeCaptureMember, index: number): void => {
      const placement: IAutoMovieTransform = {
        translation: {
          x: (member.placement?.translation.x ?? 0) + offsets[index]!.x,
          y: member.placement?.translation.y ?? 0,
          z: (member.placement?.translation.z ?? 0) + offsets[index]!.z,
        },
        rotation: member.placement?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const built = current[index]!;
      built.object.name = member.name;
      built.object.position.set(
        placement.translation.x,
        placement.translation.y,
        placement.translation.z,
      );
      built.object.quaternion.set(
        placement.rotation.x,
        placement.rotation.y,
        placement.rotation.z,
        placement.rotation.w,
      );
      built.object.updateMatrixWorld(true);
      set.add(built.object);
      set.updateMatrixWorld(true);
      marks.push(
        ...AutoMovieGeometryAffordanceMarks.of({
          path: `set/${member.name}`,
          affordances: member.affordances,
          placement,
          arrow: arrows[index]!,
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
  const size: number = extent.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    Math.max(0.005, size / 100),
    size * 10,
  );
  camera.position
    .copy(centre)
    .add(
      new THREE.Vector3(0.6, 0.45, 1).normalize().multiplyScalar(size * 1.7),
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
          // A stock pair has bounded part counts. Inspect the entire pair,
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
