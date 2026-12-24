import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieCaptureInstant,
  IAutoMovieDressingSurface,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import * as THREE from "three";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { HUMAN_CAPTURE_BODY_VIEWS } from "../HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";
import { humanCaptureSphereDistance } from "../humanCaptureSphereDistance";
import { prepareHumanCaptureCamera } from "../prepareHumanCaptureCamera";
import { tellHumanSkinStage } from "../tellHumanSkinStage";
import type { IHumanVisemeScene } from "../viseme/IHumanVisemeScene";
import { type HumanOutfit, declareHumanOutfit } from "./declareHumanOutfit";

/** How often each face of the worn cloth is divided for its picture. */
const DIVISIONS: number = 2;
/** Metres by which the drawn edge of a cloth may miss its round. */
const ROUND: number = 5e-5;

/**
 * Draw a person's neutral skin in one outfit that the compiler cut to it and hung on it.
 *
 * The outfit is shown from around, then at the collar and at the waist.
 */
export function buildHumanOutfitMatrix(
  { person, prepared, instance, root, scene, camera, raster, dispose }: Omit<IHumanVisemeScene, "mouth">,
  anatomy: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
  centre: THREE.Vector3,
  size: number,
): IAutoMovieRenderDrawScene {
  const binding: ReturnType<typeof AutoMovieHumanGarmentWearer.prepare> = AutoMovieHumanGarmentWearer.prepare(prepared);
  if (!binding.success) throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const taken: ReturnType<typeof binding.value.measure> = binding.value.measure();
  if (!taken.success)
    throw new Error(`Cannot measure the wearer: ${taken.errors.map(({ reason }) => reason).join(" ")}`, { cause: taken.errors });
  const { accepts, ...surface } = binding.value.neutral;
  const vertices: number[] = [];
  if (accepts)
    for (let i: number = 0; i < surface.positions.length / 3; ++i) if (accepts(i)) vertices.push(i);
  const wearer: IAutoMovieDressingSurface = { type: "surface", ...surface, ...(accepts ? { vertices } : {}) };

  const worn: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  function release(): void {
    for (const mesh of worn) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    worn.length = 0;
  }
  function wear(): void {
    const dressing = declareHumanOutfit(wearer, taken.value!, anatomy, outfit);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    tellHumanSkinStage(person, `wear the ${outfit}`);
    try {
      const layers = compiler.model.product(dressing, { type: "layers" });
      if (!layers.success)
        throw new Error(`Cannot wear the ${outfit}: ${layers.errors.map(({ path, reason }) => `${path}: ${reason}`).join(" ")}`,
          { cause: layers.errors });
      const { surfaces, place, shade } = AutoMovieGeometryGarment.prepareFinish(
        layers.value.map(({ cut: { topology }, support: { fabric } }) => ({ topology: topology!, thickness: fabric.thickness })),
        { levels: DIVISIONS, tolerance: ROUND },
      );
      const placed: Float64Array[] = place(layers.value.map(({ cut: { topology }, surface: { mesh } }) => {
        const points: number[] = new Array<number>(3 * topology!.masses.length);
        for (const [vertex, point] of topology!.particles.entries())
          for (let axis: number = 0; axis < 3; ++axis) points[3 * point + axis] = mesh.positions[3 * vertex + axis]!;
        return points;
      }));
      const normals: number[][] = shade(placed);
      for (const [i, { id }] of layers.value.entries()) {
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(placed[i]!, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals[i]!, 3));
        geometry.setIndex(surfaces[i]!.indices);
        const drawn: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry,
          new THREE.MeshStandardMaterial({ color: new THREE.Color(dressing.layers[i]!.color), roughness: 0.88, side: THREE.DoubleSide }));
        drawn.name = `${outfit}.${id}`;
        instance.model.object.add(drawn);
        worn.push(drawn);
      }
    } finally {
      compiler.close();
    }
  }
  try {
    wear();
  } catch (error) {
    release();
    throw error;
  }

  root.updateMatrixWorld(true);
  const joint = (name: "neck" | "spine"): THREE.Vector3 => {
    const place: IAutoMovieVector3 = surface.joints[name]!;
    return instance.model.object.localToWorld(new THREE.Vector3(place.x, place.y, place.z));
  };
  const view = (name: string): IHumanCaptureBodyView => HUMAN_CAPTURE_BODY_VIEWS.find((one) => one.name === name)!;
  const far: number = humanCaptureSphereDistance(size / 2);
  const shots: { name: string; aim: THREE.Vector3; distance: number; view: IHumanCaptureBodyView }[] = [
    ...["front", "front-left", "left", "back"].map((name) => ({ name, aim: centre, distance: far, view: view(name) })),
    ...["front", "front-left", "back"].map((name) =>
      ({ name: `collar ${name}`, aim: joint("neck"), distance: humanCaptureSphereDistance(0.22), view: view(name) })),
    ...["front", "front-left"].map((name) =>
      ({ name: `waist ${name}`, aim: joint("spine"), distance: humanCaptureSphereDistance(0.3), view: view(name) })),
  ];
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(camera);
  return {
    scene,
    camera,
    durationSeconds: shots.length,
    instants: shots.map((shot, seconds): IAutoMovieCaptureInstant =>
      ({ seconds, label: `${outfit} | ${shot.name}` })),
    fps: 1,
    width: raster,
    height: raster,
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const shot = shots[Math.max(0, Math.min(shots.length - 1, Math.floor(seconds)))]!;
      place(shot.aim, shot.distance, shot.view, shot.distance < far ? far : undefined);
    },
    dispose: (): void => {
      try {
        release();
      } finally {
        dispose();
      }
    },
  };
}
