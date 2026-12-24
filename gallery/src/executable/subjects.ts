import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieError,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieInstanceSetDesign,
  IAutoMovieModel,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanCartoon,
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderInstanceSet,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneShadow,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderInstanceSetViewerObject,
} from "@automovie/render";
import * as THREE from "three";

import { describePlaygroundFinding } from "../playground/package/describePlaygroundFinding";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneBuild } from "../scenes/data/SceneBuild";
import { WOOD_STUDY } from "../scenes/data/WOOD_STUDY";
import { prepareWoodStudy } from "../scenes/prepareWoodStudy";
import type { IWoodStudy } from "../scenes/structures/IWoodStudy";
import { TakeFace } from "../takes/TakeFace";
import { readTakeFaceFrame } from "../takes/package/readTakeFaceFrame";
import type { ITake } from "../takes/structures/ITake";

/**
 * The gallery's still studies as the subjects a draw-only page offers, for
 * `automovie capture --module`.
 *
 * `wood` draws {@link WOOD_STUDY}: its trees as instance sets under `trees`, its
 * plants under `plants`, its rocks under `rocks`, the standing adult as
 * `figure` and the ground as `ground`, under one sun that casts shadows. The
 * study's stored cameras are its views, and the delivery camera is the view of
 * the whole wood.
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  return {
    wood: {
      create: async (): Promise<IAutoMovieRenderDrawScene> => buildWood(WOOD_STUDY),
    },
  };
}

/** Build the drawable scene of one wood study. */
function buildWood(study: IWoodStudy): IAutoMovieRenderDrawScene {
  const placed: prepareWoodStudy.IPlaced = prepareWoodStudy(study);
  tell(placed.errors);
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc9dcea);

  const ground: THREE.Mesh = buildGround(study, placed);
  scene.add(ground);
  const trees: THREE.Group = group("trees");
  const sets: IAutoMovieRenderInstanceSetViewerObject[] = placed.instanceSets.map(
    (instanceSet: IAutoMovieInstanceSetDesign): IAutoMovieRenderInstanceSetViewerObject => {
      const built: IAutoMovieRenderInstanceSetViewerObject = buildTrees(instanceSet, placed.models);
      trees.add(built.object);
      return built;
    },
  );
  scene.add(trees, buildObjects("plants", placed.plants), buildObjects("rocks", placed.rocks));
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let figure: AutoMovieRenderHumanPolygon.IFigure;
  try {
    figure = buildFigure(study, placed, scene, compiler);
  } finally {
    compiler.close();
  }

  // Instance batches stay hidden until a camera that sees them updates them. One that sees the whole wood shows all.
  const overview: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, NEAR, FAR);
  overview.position.set(0, 20, 400);
  overview.updateMatrixWorld(true);
  for (const set of sets) set.update(overview, HEIGHT);

  addLights(scene, study);
  AutoMovieRenderSceneShadow.applyParticipation(scene);
  const whole: IWoodStudy.IView = placed.views["wood/whole"]!;
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, NEAR, FAR);
  camera.position.set(whole.position.x, whole.position.y, whole.position.z);
  camera.lookAt(whole.target.x, whole.target.y, whole.target.z);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / FPS,
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    views: Object.fromEntries(
      Object.entries(placed.views).map(
        ([name, view]: [string, IWoodStudy.IView]): [string, () => IAutoMovieRenderDrawView] => [
          name,
          (): IAutoMovieRenderDrawView => view,
        ],
      ),
    ),
    beforeDraw: (renderer: THREE.WebGLRenderer): void => {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
    },
    seek: async (): Promise<void> => {},
    dispose: (): void => {
      for (const set of sets) set.dispose();
      figure.dispose();
      scene.traverse((object: THREE.Object3D): void => {
        if (object instanceof THREE.DirectionalLight) object.dispose();
        if (!AutoMovieRenderThreeKind.isMesh(object)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
    },
  };
}

/** Compile one wood and draw it as instances of its tree models. */
function buildTrees(
  design: IAutoMovieInstanceSetDesign,
  models: ReadonlyMap<string, IAutoMovieModel>,
): IAutoMovieRenderInstanceSetViewerObject {
  const instanceSet: IAutoMovieCompiledInstanceSet =
    AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      instanceSet: design,
      world: { routes: [] },
      models,
    });
  return AutoMovieRenderInstanceSet.buildInstancedInstanceSet({
    instanceSet,
    models: new Map(
      instanceSet.prototypes.map(
        ({ model, lod }: IAutoMovieCompiledInstancePrototype): readonly [string, IAutoMovieModel] => [
          lod[0]!.runtimeModel,
          models.get(model)!,
        ],
      ),
    ),
  });
}

/**
 * Name on the page's console what is wrong with a study that is drawn all the same.
 *
 * @todo Waits for `IAutoMovieRenderDrawScene` to take the findings of its subject. Then a
 *   capture shows them beside the picture.
 */
function tell(errors: readonly IAutoMovieError[]): void {
  for (const error of errors) console.warn(describePlaygroundFinding(error));
}

/** Draw placed models under one named group. */
function buildObjects(name: string, objects: readonly prepareWoodStudy.IObject[]): THREE.Group {
  const root: THREE.Group = group(name);
  for (const { id, model, transform } of objects) {
    const { object }: ReturnType<typeof AutoMovieRenderSceneLayout.buildModel> =
      AutoMovieRenderSceneLayout.buildModel(model);
    object.name = id;
    object.position.set(transform.translation.x, transform.translation.y, transform.translation.z);
    object.quaternion.set(
      transform.rotation.x,
      transform.rotation.y,
      transform.rotation.z,
      transform.rotation.w,
    );
    root.add(object);
  }
  return root;
}

/** Draw the parcel as one lit surface at the ground's own heights. */
function buildGround(study: IWoodStudy, placed: prepareWoodStudy.IPlaced): THREE.Mesh {
  const { width, depth }: IWoodStudy["terrain"] = study.terrain;
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(
    width,
    depth,
    Math.ceil(width / GROUND_CELL),
    Math.ceil(depth / GROUND_CELL),
  );
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(study.origin.x + width / 2, 0, study.origin.z + depth / 2);
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  for (let k: number = 0; k < positions.count; ++k)
    positions.setY(k, placed.heightAt(positions.getX(k), positions.getZ(k)));
  geometry.computeVertexNormals();
  const mesh: THREE.Mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: new THREE.Color(study.terrain.finish.color), roughness: 1 }),
  );
  mesh.name = "ground";
  return mesh;
}

/** Stand the stock polygon adult at its place, in the pose and face its `stand` action holds. */
function buildFigure(
  study: IWoodStudy,
  placed: prepareWoodStudy.IPlaced,
  scene: THREE.Scene,
  compiler: AutoMovieCompiler,
): AutoMovieRenderHumanPolygon.IFigure {
  const { body, x, z, yaw }: IWoodStudy.IFigure = study.figure;
  const prepared: ReturnType<typeof PlaygroundPerformance.prepare> = PlaygroundPerformance.prepare({
    version: 3,
    seed: study.id,
    performers: [
      {
        ...SceneBuild.person("figure", body, x, z, yaw, [SceneBuild.act("stand", { hold: 1, sway: 0 })]),
        y: placed.figure.y,
      },
    ],
    mutuals: [],
  }, undefined, undefined, true, undefined, compiler);
  if (!prepared.success) {
    if (prepared.value === null) throw new Error(JSON.stringify(prepared.errors));
    tell(prepared.errors);
  }
  const { figures, performance } = prepared.value!;
  const figure = figures[0]!;
  if (!figure.bones) throw new Error(`Missing polygon bind for ${figure.subject}.`);
  const sample = performance.read({ filmSecond: 0 });
  if (!sample.success) throw new Error(JSON.stringify(sample.errors));
  const performer = sample.value.performers.find(({ id }) => id === "figure");
  if (!performer?.polygon) throw new Error("Missing polygon placements for figure.");
  const bones: readonly IAutoMovieHumanBindBone[] = figure.bones;
  const drawing: AutoMovieRenderHumanPolygon.IFigure = AutoMovieRenderHumanPolygon.createFigure({
    evaluate: () => ({
      bones: [...bones],
      posed: bones.map(
        ({ bone, position }: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({
          bone,
          position: { x: position[0], y: position[1], z: position[2] },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      ),
    }),
  });
  const face: ITake.IFaceFrame = readTakeFaceFrame(compiler.motion.author.expression, performer.motion);
  drawing.place(
    { posed: [...performer.polygon] },
    undefined,
    AutoMovieRenderHumanCartoon.fromChannels(TakeFace.weights(face)).expression,
  );
  const root: THREE.Group = group("figure");
  root.matrixAutoUpdate = false;
  root.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
  root.add(drawing.object);
  scene.add(root);
  return drawing;
}

/**
 * Light the wood by one shadow-casting sun under a hemisphere sky.
 *
 * The colours, strengths and shadow bias are those of ProcThreeTree 68fe2ed
 * (`lights` and `floor` in editor/studio.js, MIT). The shadow camera covers the
 * planted outline and its tallest trees.
 */
function addLights(scene: THREE.Scene, study: IWoodStudy): void {
  scene.add(new THREE.HemisphereLight(0xe5f5ff, 0xffddbf, 1.59));
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight(0xfff3d7, 3.55);
  const elevation: number = THREE.MathUtils.degToRad(study.sun.elevation);
  const azimuth: number = THREE.MathUtils.degToRad(study.sun.azimuth);
  sun.target.position.set(0, 0, -60);
  sun.position
    .set(
      Math.cos(elevation) * Math.sin(azimuth),
      Math.sin(elevation),
      Math.cos(elevation) * Math.cos(azimuth),
    )
    .multiplyScalar(2 * SHADOW_REACH)
    .add(sun.target.position);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.028;
  Object.assign(sun.shadow.camera, {
    left: -SHADOW_REACH,
    right: SHADOW_REACH,
    bottom: -SHADOW_REACH,
    top: SHADOW_REACH,
    near: SHADOW_REACH / 2,
    far: 4 * SHADOW_REACH,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
}

/** A named empty group. */
function group(name: string): THREE.Group {
  const root: THREE.Group = new THREE.Group();
  root.name = name;
  return root;
}

/** Picture size, pixels. */
const WIDTH: number = 1280;

/** See `WIDTH`. */
const HEIGHT: number = 720;

/** The vertical angle every stored view shares, degrees. */
const FOV: number = 55;

/** Clip distances, metres: a leaf beside the eye and the far corner of the parcel. */
const NEAR: number = 0.05;

/** See `NEAR`. */
const FAR: number = 800;

/** Frames per second of the still's one frame. */
const FPS: number = 30;

/** Ground lattice cell, metres: fifteen samples of the relief's finest 30 m wave. */
const GROUND_CELL: number = 2;

/** Half the shadow map's side, metres: the 120 m stand's half diagonal, so every trunk lies inside. */
const SHADOW_REACH: number = 90;
