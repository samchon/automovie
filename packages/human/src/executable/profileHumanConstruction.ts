import type { AutoMovieCompiler } from "@automovie/compiler";

import { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import { smoothSkinNormals } from "../internal/skin-rig/smoothSkinNormals";
import { trimHumanSkin } from "../internal/skin-rig/trimHumanSkin";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { takeHumanProduct } from "./takeHumanProduct";

/**
 * Construct one ordinary adult's neutral mesh from the original measurements.
 * The caller times the first build. No archive or previous compiler supplies
 * any part of the surface. Binding uses these same retained rows and normals.
 *
 * @param Compiler The compiler of the runner, opened once for this construction.
 * @param phase Marks the start of each step and the end of materialization.
 * @param added Millimetres added to the waist, so that a later call has another input.
 */
export function profileHumanConstruction(
  Compiler: typeof AutoMovieCompiler,
  phase: (name: string) => void,
  added: number = 0,
): { positions: number[]; indices: number[]; normals: number[] } {
  const parameters = structuredClone(HUMAN_CAST.hana!.parameters);
  parameters.body.anatomy!.waistCircumference! += added;
  phase("preparation");
  const compiler = new Compiler();
  try {
    const id = "survey-adult";
    const preparation = takeHumanProduct("the skin's preparation", compiler.model.product({
      type: "skin", id, detail: "coordinates",
      human: { type: "human", id, parameters },
    }, { type: "skinPreparation" }), true);
    phase("surface");
    const surface = prepareHumanSkinSurface(preparation);
    if (!surface.success)
      throw new Error("Cannot construct the neutral skin", { cause: surface.errors });
    phase("trim");
    const { positions, indices } = trimHumanSkin(surface.value.mesh);
    phase("normals");
    const normals = smoothSkinNormals(positions, indices);
    phase("materialized");
    return { positions, indices, normals };
  } finally {
    compiler.close();
  }
}
