import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieFilmView,
  IAutoMoviePerformanceReader,
  IAutoMovieGarmentLayer,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderGarment,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderFilm,
  type IAutoMovieRenderFilmProduction,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanFilmFigure } from "./IHumanFilmFigure";
import type { IHumanFilmPreparation } from "./IHumanFilmPreparation";
import { declareHumanFilm } from "./declareHumanFilm";
import { drawHumanFilmPolygon } from "./drawHumanFilmPolygon";
import { drawHumanFilmSkin } from "./drawHumanFilmSkin";
import { HUMAN_FILM_GARMENT, HUMAN_FILM_PERSON, HUMAN_FILM_WEARER, prepareHumanFilm } from "./prepareHumanFilm";

/**
 * The film of one clothed person, drawn as the polygon man or in the prepared skin.
 *
 * It takes the garment levels, the slices and the voice through the same film path
 * as a production, so a capture or the inspector shows what a production would.
 */
export function createHumanFilm(figure: "polygon" | "skin"): IAutoMovieRenderFilm {
  return {
    durationSeconds: declareHumanFilm.SECONDS,
    fps: declareHumanFilm.FPS,
    create: async (): Promise<IAutoMovieRenderFilmProduction> => {
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      const start: number = performance.now();
      function phase(name: string): void {
        console.info("human.film.stage " + JSON.stringify({ phase: name, elapsedMs: performance.now() - start }));
      }
      try {
        const film: IHumanFilmPreparation = prepareHumanFilm(compiler, phase);
        console.info("human.film.levels " + JSON.stringify(film.levels.map(({ id, drift }) => ({ id, drift }))));
        phase("figure");
        const drawn: IHumanFilmFigure = figure === "polygon"
          ? drawHumanFilmPolygon(compiler, film.bones, film.contacts)
          : await drawHumanFilmSkin(HUMAN_FILM_PERSON, film.humanoid, film.performance);
        phase("mounted");
        return mount(compiler, film, drawn);
      } catch (error) {
        compiler.close();
        throw error;
      }
    },
  };
}

function mount(
  compiler: AutoMovieCompiler,
  film: IHumanFilmPreparation,
  figure: IHumanFilmFigure,
): IAutoMovieRenderFilmProduction {
  const { production, performance: played, levels } = film;
  const entry: string = film.declaration.sequence.entries[0]!.id;
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe5ea);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a948c, 1.6));
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  const floor: THREE.Mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 16).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 1 }),
  );
  floor.name = "floor";
  figure.object.name = HUMAN_FILM_WEARER;
  scene.add(floor, figure.object);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  let stand: IAutoMovieRigidTransform["position"] = { x: 0, y: 0, z: 0 };

  function filmSecondOf(seconds: number): number {
    const clock: ReturnType<typeof production.layerClock> = production.layerClock(entry, seconds);
    if (!clock.success) throw new Error(`The film has no picture at ${seconds} s.`);
    return clock.value.filmSecond;
  }

  function seek(seconds: number): void {
    const filmSecond: number = filmSecondOf(seconds);
    const view: ReturnType<typeof production.layerCamera> = production.layerCamera(entry, seconds);
    if (!view.success) throw new Error(`The film has no picture at ${seconds} s.`);
    aim(camera, view.value);
    const sample: ReturnType<typeof played.read> = played.read({ filmSecond });
    if (!sample.success) throw new Error(sample.errors[0]!.reason, { cause: sample.errors });
    const performer: IAutoMoviePerformanceReader.ISubject = sample.value.performers[0]!;
    const moved: IAutoMovieVector3 = performer.motion?.pose.root?.translation ?? { x: 0, y: 0, z: 0 };
    stand = { x: performer.root.position.x + moved.x, y: 0, z: performer.root.position.z + moved.z };
    figure.place(performer, filmSecond);
    scene.updateMatrixWorld(true);
  }

  /** Look at a height of the person, wherever they stand. */
  function follow(height: number, offset: IAutoMovieVector3): () => IAutoMovieRenderDrawView {
    return (): IAutoMovieRenderDrawView => {
      const target: IAutoMovieVector3 = { x: stand.x, y: height, z: stand.z };
      return { target, position: { x: target.x + offset.x, y: height + offset.y, z: target.z + offset.z } };
    };
  }

  return {
    scene,
    camera,
    playback: { production },
    garments: {
      detail: { pixels: 4, lookahead: 0.5, promotions: 1, demotion: { seconds: 0.5, share: 0.75 } },
      interval: 0.25,
      wearers: (): readonly IAutoMovieRenderFilmProduction.IWearer[] => [AutoMovieRenderGarment.wearer({
        actor: HUMAN_FILM_WEARER,
        garments: [{
          subject: HUMAN_FILM_GARMENT, item: HUMAN_FILM_GARMENT, cut: `${HUMAN_FILM_GARMENT}.cut`, finish: INDIGO,
        }],
        levels,
      })],
    },
    slices: SLICES.map((height): IAutoMovieRenderFilmProduction.ISlice => ({
      path: "", height,
      layers: [
        { layer: "body", pattern: `${HUMAN_FILM_WEARER}/**` },
        { layer: HUMAN_FILM_GARMENT, pattern: `soft:${HUMAN_FILM_GARMENT}` },
      ],
    })),
    views: {
      face: follow(1.5, { x: 0.12, y: 0.02, z: 0.75 }),
      waist: follow(0.9, { x: 0.35, y: 0.1, z: 1.1 }),
      side: follow(0.9, { x: 3, y: 0, z: 0 }),
      back: follow(0.9, { x: 0, y: 0, z: -3 }),
    },
    ready: (seconds: number): Promise<void> => figure.ready(filmSecondOf(seconds)),
    seek,
    dispose: (): void => {
      figure.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      compiler.close();
    },
  };
}

/** Put a camera where the film has it, with the film's lens. */
function aim(
  camera: THREE.PerspectiveCamera,
  { camera: { position, rotation }, projection }: Pick<IAutoMovieFilmView, "camera" | "projection">,
): void {
  camera.position.set(position.x, position.y, position.z);
  camera.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  camera.near = projection.near;
  camera.far = projection.far;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(projection.top / projection.near));
  camera.aspect = projection.right / projection.top;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

/** World heights of the cuts, metres: the hips and the thighs. */
const SLICES: readonly number[] = [0.88, 0.62];

const INDIGO: IAutoMovieGarmentLayer["finish"] = {
  id: "indigo", baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null }, roughness: 0.8, metallic: 0,
};
