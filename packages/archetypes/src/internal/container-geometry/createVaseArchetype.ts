import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { turnedForm } from "../detail-forms/turnedForm";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { declareVesselWell } from "./declareVesselWell";
import { detailVesselWell } from "./detailVesselWell";
import { drawVessel } from "./drawVessel";

/** An open glass vase grasped round its middle. */
export function createVaseArchetype(
  params: AutoMovieArchetypeVase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVase.Affordance,
  AutoMovieArchetypeVase.Dimension
> {
  const build = { ...VESSEL_BUILDS.vase, ...params.build };
  const well = declareVesselWell(
    build,
    { ...VESSEL_COLORS.vase, ...params.colors }.body,
  );
  const model: IAutoMovieModelDeclaration<
    AutoMovieArchetypeVase.Affordance,
    AutoMovieArchetypeVase.Dimension
  > = {
    type: "model",
    location: params.location,
    id: params.id ?? "vase",
    name: "vase",
    draw: drawVessel("vase", params, seed),
    parts: well.parts,
    connections: well.connections,
    sites: touching([
      ...well.sites,
      {
        id: "body",
        symmetry: "round",
        at: {
          part: null,
          offset: {
            y: {
              operator: "*",
              left: { dimension: "height" },
              right: 0.5,
            },
          },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: { dimension: "diameter" },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "glass" },
  };
  return dressModel(
    model,
    params.detail,
    [
      [
        /^floor$/,
        turnedForm([
          [0.7, 0.3],
          [0.8, 0.05],
          [0.88, 0],
          [0.96, 0.15],
          [1, 0.35],
          [1, 1],
        ]),
      ],
    ],
    () => detailVesselWell(build, { bead: scaled<never>(0.25, build.wall) }),
  );
}
