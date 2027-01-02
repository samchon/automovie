import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanParameters } from "@automovie/interface";

import { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import { smoothSkinNormals } from "../internal/skin-rig/smoothSkinNormals";
import { trimHumanSkin } from "../internal/skin-rig/trimHumanSkin";
import { bareHumanParameters } from "./capture/bareHumanParameters";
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
): {
  positions: number[];
  indices: number[];
  normals: number[];
  input: IAutoMovieHumanParameters;
  diagnostics: readonly IAutoMovieConstructionDiagnostic[];
  boundaries?: Readonly<Record<string, Int32Array>>;
  openBoundaries?: ReadonlySet<string>;
} {
  phase("preparation");
  const parameters = structuredClone(bareHumanParameters(HUMAN_CAST.hana!.parameters));
  parameters.body.anatomy!.waistCircumference! += added;
  const compiler = new Compiler();
  try {
    const id = "survey-adult";
    const preparation = takeHumanProduct("the skin's preparation", compiler.model.product({
      type: "skin", id, detail: "coordinates",
      human: { type: "human", id, parameters },
    }, { type: "skinPreparation" }), true);
    phase("surface");
    const surface = prepareHumanSkinSurface.shell(preparation, {
      constructionPhase: phase,
      observe(name, construct) {
        phase(name);
        return construct();
      },
    });
    if (!surface.success)
      throw new Error("Cannot construct the neutral skin", { cause: surface });
    phase("trim");
    const mesh = trimHumanSkin(surface.value.mesh, "geometry");
    phase("normals");
    const normals = smoothSkinNormals(mesh.positions, mesh.indices);
    phase("materialized");
    const { openBoundaries, ...rest } = mesh;
    return {
      ...rest,
      ...(openBoundaries !== undefined ? { openBoundaries: new Set(openBoundaries) } : {}),
      input: parameters,
      normals,
      diagnostics: surface.value.options.diagnostics ?? [],
    };
  } finally {
    compiler.close();
  }
}
