import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IVesselInputs } from "./IVesselInputs";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { declareVesselWell } from "./declareVesselWell";
import { detailNotches } from "./detailNotches";
import { detailVesselWell } from "./detailVesselWell";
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
  const model: IAutoMovieModelDeclaration<
    "edge" | "inside" | "body" | `rest-${number}`,
    IVesselInputs.Dimension
  > = {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawVessel(kind, params, seed),
    parts: well.parts,
    groups: well.groups,
    connections: well.connections,
    sites: touching([
      ...well.sites,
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
  // A bowl swells above its foot ring. The upright side of an ashtray only stands on a rounded heel.
  if (params.detail !== "high") return model;
  const plain = detailVesselWell(build, {
    rows: [
      [0, 0],
      [0.08, 0.13],
      [0.2, 0.3],
      [0.35, 0.46],
      [0.5, 0.61],
      [0.65, 0.74],
      [0.8, 0.86],
    ],
  });
  const dressed = dressModel(
    model,
    params.detail,
    [
      [
        /^floor$/,
        turnedForm([
          [0.8, 0.2],
          [0.82, 0],
          [0.9, 0],
          [0.94, 0.3],
          [1, 0.6],
          [1, 1],
        ]),
      ],
    ],
    () => build.notches ? [] : plain,
  );
  return build.notches ? {
    ...dressed,
    groups: [...(dressed.groups ?? []), detailNotches(build, build.notches, plain)],
  } : dressed;
}
