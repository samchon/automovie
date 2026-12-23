import { AutoMovieCompiler } from "@automovie/compiler";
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
import type { IHumanVisemeScene } from "../viseme/IHumanVisemeScene";
import { type HumanOutfit, declareHumanOutfit } from "./declareHumanOutfit";

/**
 * Draw a person's neutral skin in outfits that the compiler cut to it and hung on it.
 *
 * Each outfit is shown from around, then at the collar and at the waist. The coat is
 * also taken off, which shows the shirt below. The time that each outfit took to be
 * cut and worn is reported as `human.outfit`.
 */
export function buildHumanOutfitMatrix(
  { prepared, instance, root, scene, camera, raster, dispose }: Omit<IHumanVisemeScene, "mouth">,
  anatomy: IAutoMovieHumanBodyAnatomy,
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

  const worn: Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>> = new Map();
  function release(): void {
    for (const mesh of worn.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    worn.clear();
  }
  function wear(outfit: HumanOutfit): void {
    const dressing = declareHumanOutfit(wearer, taken.value!, anatomy, outfit);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const start: number = performance.now();
      const layers = compiler.model.product(dressing, { type: "layers" });
      const milliseconds: number = performance.now() - start;
      if (!layers.success)
        throw new Error(`Cannot wear the ${outfit}: ${layers.errors.map(({ path, reason }) => `${path}: ${reason}`).join(" ")}`,
          { cause: layers.errors });
      console.info("human.outfit " + JSON.stringify({
        outfit, milliseconds,
        layers: layers.value.map(({ id, cut }) => ({ id, particles: cut.topology?.masses.length })),
      }));
      for (const [i, { id, surface: { mesh } }] of layers.value.entries()) {
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(mesh.positions, 3));
        geometry.setIndex(mesh.indices);
        geometry.computeVertexNormals();
        const drawn: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry,
          new THREE.MeshStandardMaterial({ color: new THREE.Color(dressing.layers[i]!.color), roughness: 0.88, side: THREE.DoubleSide }));
        drawn.name = `${outfit}.${id}`;
        instance.model.object.add(drawn);
        worn.set(drawn.name, drawn);
      }
    } finally {
      compiler.close();
    }
  }
  try {
    wear("coat");
    wear("hoodie");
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
  const frames = LOOKS.flatMap((look) => shots.map((shot) => ({ look, shot })));
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(camera);
  return {
    scene,
    camera,
    durationSeconds: frames.length,
    instants: frames.map(({ look, shot }, seconds): IAutoMovieCaptureInstant =>
      ({ seconds, label: `${look.name} | ${shot.name}` })),
    fps: 1,
    width: raster,
    height: raster,
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const { look, shot } = frames[Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))]!;
      for (const [name, mesh] of worn) mesh.visible = look.layers.includes(name);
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

const LOOKS: readonly { name: string; layers: readonly string[] }[] = [
  { name: "shirt", layers: ["coat.trousers", "coat.shirt"] },
  { name: "coat", layers: ["coat.trousers", "coat.shirt", "coat.coat"] },
  { name: "hoodie", layers: ["hoodie.trousers", "hoodie.hoodie"] },
];
