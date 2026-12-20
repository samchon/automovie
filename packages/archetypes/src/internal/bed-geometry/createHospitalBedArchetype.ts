import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/** Caster radius, metres: half the GoBed II sheet's 6 in (15.2 cm) casters. */
const CASTER: number = 0.152 / 2;

/**
 * Where the casters stand across the bed from the centre, as a share of the
 * patient surface's width: an estimate. The GoBed II sheet gives its overall
 * width only with the siderails up, which is not the base's.
 */
const SPREAD: number = 1 / 3;

/** Each siderail, its side and the edges of the base and the rail that meet. */
const RAILS = [
  ["left", 1, "max", "min"],
  ["right", -1, "min", "max"],
] as const;

/** A hospital bed with four casters, a litter, a mattress and fixed rails. */
export function createHospitalBedArchetype(
  params: AutoMovieArchetypeHospitalBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const litter = { dimension: "litter" } as const;
  const thickness = { dimension: "thickness" } as const;
  const overallWidth = { dimension: "overallWidth" } as const;
  const overallLength = { dimension: "overallLength" } as const;
  const rail = { dimension: "rail" } as const;
  const mass = { dimension: "mass" } as const;
  const deck = { operator: "-", left: litter, right: 2 * CASTER } as const;
  const railWidth = { operator: "/", left: { operator: "-", left: overallWidth, right: width }, right: 2 } as const;
  const railHeight = { operator: "+", left: thickness, right: rail } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "hospital bed",
    draw: drawBed("hospital", params, seed),
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
          id: `caster-${k}`,
          shape: { type: "sphere", radius: CASTER },
          color: "#3a3d42",
        }),
      ),
      {
        id: "base",
        shape: {
          type: "box",
          width,
          height: deck,
          depth: overallLength,
        },
        color: "#c9cdd2",
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
      ...RAILS.map(
        ([side]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
          id: `rail-${side}`,
          shape: {
            type: "box",
            width: railWidth,
            height: railHeight,
            depth: length,
          },
          color: "#c9cdd2",
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: litter } },
        child: { part: "base", align: { y: "max" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      ...BED_CORNERS.map(
        ([k, sx, , , z]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: {
            part: "base",
            align: { y: "min", z },
            offset: {
              x: { operator: "*", left: sx * SPREAD, right: width },
            },
          },
          child: { part: `caster-${k}`, align: { y: "max", z } },
        }),
      ),
      ...RAILS.map(
        ([side, , edge, inner]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: { part: "base", align: { x: edge, y: "max" } },
          child: { part: `rail-${side}`, align: { x: inner, y: "min" } },
        }),
      ),
    ],
    sites: [
      ...declareBedSites("mattress", width, length),
      ...RAILS.map(
        ([
          side,
          sign,
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeHospitalBed.Affordance>, AutoMovieArchetypeBed.Dimension> => ({
          id: `${side}Rail`,
          kind: "bar",
          symmetry: "half",
          at: {
            part: `rail-${side}`,
            align: { y: "max" },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "power",
          length,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
