import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { FLOOR_HAZARD_UNITS } from "./FLOOR_HAZARD_UNITS";

type Dimension = AutoMovieArchetypeFloorHazardPatch.Dimension;
type Affordance = AutoMovieArchetypeFloorHazardPatch.Affordance;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive authored length of the patch or sign.",
};

const OFFSET: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "m",
  minimum: null,
  maximum: null,
  source: "Authored place of the sign on the floor.",
};

/** A flat polygon of water on the floor, with an optional folding sign. */
export function createFloorHazardPatchArchetype(
  params: AutoMovieArchetypeFloorHazardPatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, footprint, sign, ...fixed } = params;
  const thickness = { dimension: "thickness" } as const;
  const water: Node<IAutoMovieModelElement> = {
    id: "water",
    color: kind === "puddle" ? "#5f7384" : "#a9bac6",
    opacity: 0.6,
    roughness: 0.05,
    shape: {
      type: "extrusion",
      // Turned flat below, so an outline point's `y` is the floor's `-z`.
      outer: footprint.map(({ x, z }) => ({ x, y: -z })),
      depth: thickness,
    },
  };
  const parts: Node<IAutoMovieModelElement>[] = [water];
  const connections: Node<IAutoMovieModelConnection>[] = [
    {
      parent: { part: null },
      child: {
        part: "water",
        align: { z: "min" },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "perimeter",
      kind: "surface",
      at: { part: null, offset: { y: thickness } },
      outline: footprint.map(({ x, z }) => ({ x, y: 0, z })),
    },
    {
      id: "center",
      kind: "surface",
      at: {
        part: "water",
        align: { x: "center", y: "center", z: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
  ];
  const signParts = ["sign-front", "sign-back"];
  if (sign !== undefined) {
    const x = { dimension: "signX" } as const;
    const z = { dimension: "signZ" } as const;
    const half: IAutoMovieModelDeclaration.IBind<number, Dimension> = {
      operator: "*",
      left: 0.5,
      right: { dimension: "signSpread" },
    };
    const apex = {
      part: null,
      offset: { x, y: { dimension: "signHeight" }, z },
    } as const;
    for (const [name, side] of [
      ["sign-front", 1],
      ["sign-back", -1],
    ] as const)
      parts.push({
        id: name,
        color: "#f2c230",
        surface: "plastic",
        shape: {
          type: "strut",
          section: {
            width: { dimension: "signWidth" },
            depth: { dimension: "signPanel" },
          },
          from: {
            part: null,
            offset: {
              x,
              z: {
                operator: "+",
                left: z,
                right: { operator: "*", left: side, right: half },
              },
            },
          },
          to: apex,
        },
      });
    sites.push({
      id: "signGrip",
      kind: "handle",
      symmetry: "none",
      at: {
        ...apex,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: { dimension: "signPanel" },
      length: { dimension: "signWidth" },
    });
  }
  return {
    type: "model",
    location,
    id: id ?? "floorHazard",
    name: kind === "puddle" ? "puddle" : "wet floor patch",
    draw: {
      family: "floorHazardPatch",
      units: FLOOR_HAZARD_UNITS,
      seed,
      fixed: { ...fixed, ...sign },
      choices: {
        kind: {
          value: kind,
          options: {
            puddle: {
              limits: {
                thickness: LENGTH,
                mass: { ...LENGTH, unit: "kg", source: "Weigh the water poured." },
              },
            },
            wetFloorPatch: {
              limits: {
                thickness: LENGTH,
                mass: { ...LENGTH, unit: "kg", source: "Weigh the water poured." },
              },
            },
          },
        },
        sign: {
          value: sign === undefined ? "none" : "present",
          options: {
            none: {},
            present: {
              limits: {
                signWidth: LENGTH,
                signHeight: LENGTH,
                signSpread: LENGTH,
                signPanel: LENGTH,
                signX: OFFSET,
                signZ: OFFSET,
                signMass: { ...LENGTH, unit: "kg", source: "Weigh the sign." },
              },
            },
          },
        },
      },
    },
    parts,
    connections,
    sites,
    physics: {
      mass:
        sign === undefined
          ? { dimension: "mass" }
          : {
              operator: "+",
              left: { dimension: "mass" },
              right: { dimension: "signMass" },
            },
      material: "composite",
      acoustic: "soft",
      ...(sign === undefined
        ? {}
        : {
            shares: [
              { parts: ["water"], mass: { dimension: "mass" } },
              { parts: signParts, mass: { dimension: "signMass" } },
            ],
          }),
    },
  };
}
