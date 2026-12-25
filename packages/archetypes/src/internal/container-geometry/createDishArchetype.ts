import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { touching } from "../contact-surfaces/touching";
import type { IVesselInputs } from "./IVesselInputs";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

/** A ceramic bowl held from beneath in two hands. */
export function createDishArchetype(
  kind: "bowl",
  params: IVesselInputs & {
    build?: Partial<IVesselInputs.IBuilds["bowl"]>;
  },
  seed?: number,
): IAutoMovieModelDeclaration<
  "edge" | "inside" | "body",
  IVesselInputs.Dimension
>;

/** A glass ashtray pinched from below, with notches for cigarettes. */
export function createDishArchetype(
  kind: "ashtray",
  params: IVesselInputs & {
    build?: Partial<IVesselInputs.IBuilds["ashtray"]>;
  },
  seed?: number,
): IAutoMovieModelDeclaration<
  "edge" | "inside" | "body" | `rest-${number}`,
  IVesselInputs.Dimension
>;
export function createDishArchetype(
  kind: "bowl" | "ashtray",
  params: IVesselInputs & {
    build?: Partial<IVesselInputs.IBuilds["ashtray"]>;
  },
  seed?: number,
): IAutoMovieModelDeclaration<
  "edge" | "inside" | "body" | `rest-${number}`,
  IVesselInputs.Dimension
> {
  const build: IVesselInputs.IDishBuild = {
    ...VESSEL_BUILDS[kind],
    ...params.build,
  };
  const { body } = { ...VESSEL_COLORS[kind], ...params.colors };
  const well = declareVesselWell(build, body);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawVessel(kind, params, seed),
    parts: well.parts,
    connections: well.connections,
    sites: touching([
      ...well.sites,
      ...well.rests,
      {
        id: "body",
        symmetry: "round",
        at: {
          part: "floor",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: build.floor,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: build.material,
    },
  };
}
