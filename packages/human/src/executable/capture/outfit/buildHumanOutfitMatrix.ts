import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieDressingSurface,
  IAutoMovieHumanBodyAnatomy,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { takeHumanProduct } from "../../takeHumanProduct";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { tellHumanSkinStage } from "../tellHumanSkinStage";
import { type HumanOutfit, declareHumanOutfit } from "./declareHumanOutfit";

/** How often each face of the worn cloth is divided for its picture. */
const DIVISIONS: number = 2;
/** Metres by which the drawn edge of a cloth may miss its round. */
const ROUND: number = 5e-5;

/**
 * Draw a person's neutral skin in one outfit that the compiler cut to it and hung on it.
 *
 * Where the outfit cannot be measured, cut or hung the person is drawn without it, and
 * standard error names the reason.
 *
 * @param shots Pictures of the neutral pose, in which the cloth hangs.
 */
export function buildHumanOutfitMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  anatomy: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
): IHumanCaptureActionScene {
  const { person, prepared, instance }: IHumanCaptureFigure = figure;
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
    const dressing = declareHumanOutfit(wearer, taken.value!, anatomy, outfit);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    tellHumanSkinStage(person, `wear the ${outfit}`);
    try {
      const layers = takeHumanProduct(`the worn ${outfit}`, compiler.model.product(dressing, { type: "layers" }));
      const { surfaces, place, shade } = AutoMovieGeometryGarment.prepareFinish(
        layers.map(({ cut: { topology }, support: { fabric } }) => ({ topology: topology!, thickness: fabric.thickness })),
        { levels: DIVISIONS, tolerance: ROUND },
      );
      const placed: Float64Array[] = place(layers.map(({ cut: { topology }, surface: { mesh } }) => {
        const points: number[] = new Array<number>(3 * topology!.masses.length);
        for (const [vertex, point] of topology!.particles.entries())
          for (let axis: number = 0; axis < 3; ++axis) points[3 * point + axis] = mesh.positions[3 * vertex + axis]!;
        return points;
      }));
      const normals: number[][] = shade(placed);
      for (const [i, { id }] of layers.entries()) {
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(placed[i]!, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals[i]!, 3));
        geometry.setIndex(surfaces[i]!.indices);
        const { color } = dressing.layers.find((layer) => layer.id === id)!;
        const drawn: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry,
          new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.88, side: THREE.DoubleSide }));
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
    console.error(`The person is drawn without the ${outfit}:`, error);
  }
  try {
    return {
      ...buildHumanCaptureSurvey(figure, shots),
      dispose: (): void => {
        try {
          release();
        } finally {
          figure.dispose();
        }
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
