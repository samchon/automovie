import { AutoMovieGeometryPlantingGrowthOperations } from "@automovie/geometry";
import type { IAutoMoviePlantingChild, IAutoMoviePlantingDomain } from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderPlantingObject,
} from "@automovie/render";
import * as THREE from "three";

import { PLANTING_STUDY } from "../../scenes/data/PLANTING_STUDY";

/**
 * The grown plant study as a subject for `automovie capture --module`, apart
 * from the wood's module because it needs no performer.
 *
 * `planting` draws {@link PLANTING_STUDY} alone at the origin, with the view
 * `fork/<child>` at each fork of its stem.
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  return {
    planting: {
      create: async (): Promise<IAutoMovieRenderDrawScene> => buildPlanting(PLANTING_STUDY),
    },
  };
}

/**
 * Build the drawable scene of one grown plant.
 *
 * Each fork view stands five stem diameters from the authored offset it looks
 * at on an unjittered stem, so an edit of the branching keeps every camera.
 */
function buildPlanting(domain: IAutoMoviePlantingDomain): IAutoMovieRenderDrawScene {
  const { length, radius, children }: IAutoMoviePlantingDomain["structure"] = domain.structure;
  const result = AutoMovieRenderSceneLayout.buildPlantingObject({
    plant: AutoMovieGeometryPlantingGrowthOperations.growPlanting(domain),
    arrangement: {
      cluster: domain.id,
      domain: domain.id,
      placements: [
        {
          id: `${domain.id}/0`,
          slot: 0,
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ],
      rejected: 0,
      bounds: null,
    },
    levels: [
      {
        tier: "full",
        minimumPixels: 0,
        deadband: 0,
        detail: {
          tolerance: STEM_TOLERANCE,
          minRadius: 0,
          joinDeg: JOIN_DEG,
          leafShare: 1,
          maxLeafGrowth: 1,
        },
      },
    ],
  });
  if (!result.success)
    throw new Error(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const built: IAutoMovieRenderPlantingObject = result.value;
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1.5, 3, 2.5);
  scene.add(built.object, new THREE.AmbientLight(0xffffff, 0.75), key, key.target);

  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
  camera.position.set(0, 0.7 * length, 3 * length);
  camera.lookAt(0, 0.7 * length, 0);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / FPS,
    fps: FPS,
    width: RASTER,
    height: RASTER,
    views: Object.fromEntries(
      children.map(
        ({ id, offset }: IAutoMoviePlantingChild): [string, () => IAutoMovieRenderDrawView] => [
          `fork/${id}`,
          (): IAutoMovieRenderDrawView => ({
            position: { x: 0, y: offset * length, z: 10 * radius },
            target: { x: 0, y: offset * length, z: 0 },
          }),
        ],
      ),
    ),
    seek: async (): Promise<void> => {},
    dispose: built.dispose,
  };
}

/** How far a limb's flat sides may lie under its round surface, metres. */
const STEM_TOLERANCE: number = 0.0003;

/** Largest bend between a branch and the child that carries it on, degrees. */
const JOIN_DEG: number = 30;

/** Width and height of each picture, pixels. */
const RASTER: number = 960;

/** Frames per second of the still's one frame. */
const FPS: number = 30;
