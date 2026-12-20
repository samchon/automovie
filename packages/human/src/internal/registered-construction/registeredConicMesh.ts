import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { finishHumanOrbitalTrim } from "../head/eyelid/finishHumanOrbitalTrim";
import { humanFinding } from "../model/humanFinding";
import { resolveHumanMasterLodGrid } from "../native-body/master-lod/resolveHumanMasterLodGrid";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { registerHumanBodyMesh } from "../skin-rig/registerHumanBodyMesh";

export function registeredConicMesh(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
  plan: IAutoMovieHumanEyelid.IBodyOpenings,
  producer: string,
): IAutoMovieResult<Pick<IAutoMovieConstructionRealization.IRealization, "mesh"> &
  Pick<IPrepareHumanSkinOptions, "lidMargins">, ReturnType<typeof humanFinding>, null> {
  const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map();
  for (const { part, loft } of body.prepared.rawSources?.values() ?? [])
    if (part && loft) lofts.set(part, loft);

  const grid: ReturnType<typeof resolveHumanMasterLodGrid> | undefined =
    construction.grid && resolveHumanMasterLodGrid(
      construction.grid, "trunk", (_name: string, station: number): number => station, plan.construction.root,
    );
  const host: IAutoMovieConstructionRealization.IRealization = AutoMovieGeometryConstruction.realize(
    plan.construction, {
      chord: construction.chord!,
      ...(construction.chords && { chords: new Map(Object.entries(construction.chords)) }),
      ...(grid && { grid }),
      sources: body.lane.sourceParts,
      lofts,
    },
  );
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const { node, contract, detail } of host.diagnostics)
    errors.push(humanFinding(producer, "unsupported", ["construction"], contract, detail, node));
  if (errors.length) return { success: false, value: null, errors };

  // Solid cycles reuse physical indices across faces. The lid closure
  // appends to the same rows, sharing the rim and a single pole per lid.
  // Reflect once into forward/up/right without reindexing any chart.
  const lidMargins: Record<string, NonNullable<IPrepareHumanSkinOptions["lidMargins"]>[string]> = {};
  const mesh: IAutoMovieConstructionRealization.IMesh = registerHumanBodyMesh(
    finishHumanOrbitalTrim(host, plan.openings, (owner, anterior, posterior): void => {
      lidMargins[owner] = { anterior, posterior };
    }),
  );
  return { success: true, value: { mesh, lidMargins } };
}
