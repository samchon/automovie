import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";
import { ESCALATOR_PITCH } from "./ESCALATOR_PITCH";
import { ESCALATOR_UNITS } from "./ESCALATOR_UNITS";
import { inclinesEscalator } from "./inclinesEscalator";

type Dimension = AutoMovieArchetypeEscalator.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
type Place = (x: Value, y: Value) => Anchor;

/** Fixed plates, step runs and rail centre lines for a storey. */
export function createEscalatorArchetype(
  params: AutoMovieArchetypeEscalator.IParams,
  seed: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEscalator.Affordance, Dimension> {
  const { incline, speed, plate, landing, railOffset, railDiameter } = params;
  const flat = { dimension: "flat" } as const;
  const width = { dimension: "width" } as const;
  const upper = { dimension: "upperRadius" } as const;
  const lower = { dimension: "lowerRadius" } as const;
  const side: Value = { operator: "*", left: 0.5, right: width };
  const otherSide: Value = { operator: "*", left: -0.5, right: width };
  const rail: Value = { operator: "+", left: side, right: railOffset };
  const across: Value = { operator: "*", left: 2, right: rail };
  // Below a level step: its plate, and half its depth, which outdoes the rise of the
  // steepest incline over the half of the step that lies downhill of its middle.
  const drop: number = params.moving === true ? plate + ESCALATOR_PITCH / 2 : 0;

  // The ray tangent to both transitions meets the upper centre's height.
  const centre: Anchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: lower, z: flat },
        turn: { x: 90 - incline },
        reach: { z: { operator: "+", left: lower, right: upper } },
      },
      stop: {
        plane: {
          part: null,
          offset: { y: { operator: "-", left: { dimension: "rise" }, right: upper } },
        },
      },
    },
  };
  const low = (z: Value): Place => (x, y) => ({ part: null, offset: { x, y, z } });
  const high = (z: Value): Place => (x, y) => ({
    ...centre,
    offset: { x, y: { operator: "+", left: upper, right: y }, z },
  });
  const runs = [
    { run: "lower", from: low(0), to: low(flat) },
    { run: "incline", from: low(flat), to: high(0) },
    { run: "upper", from: high(0), to: high(flat) },
  ];
  const landings = declareBoxes<Dimension>(
    (
      [
        ["lowerLanding", low(0), "max"],
        ["upperLanding", high(flat), "min"],
      ] as const
    ).map(([id, at, comb]) => ({
      id,
      size: [across, plate, landing],
      on: at(0, 0),
      by: { y: "max", z: comb },
      color: "#8a8f96",
    })),
  );
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "escalator",
    name: "escalator",
    draw: takeStatedSizes<Dimension>({
      family: "escalator",
      units: ESCALATOR_UNITS,
      seed,
      fixed: { rise: params.rise, width: params.width, handrail: params.handrail, mass: params.mass },
      bands: { width: ESCALATOR_BANDS.width, handrail: ESCALATOR_BANDS.handrail },
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Installed mass" } },
      choices: { incline: { value: String(incline), options: inclinesEscalator(speed) } },
    }),
    parts: [
      ...landings.parts,
      ...runs.map(
        ({ run, from, to }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
          id: `${run}Steps`,
          // The incline meets the level runs vertically, not square to the slope.
          shape: run === "incline"
            ? {
                type: "loft",
                outer: [from, to].map((at) => [
                  at(otherSide, -drop),
                  at(side, -drop),
                  at(side, -drop - plate),
                  at(otherSide, -drop - plate),
                ]),
              }
            : { type: "box", width, height: plate, depth: flat },
          color: "#4b5058",
        }),
      ),
      ...declareBars<Dimension>(
        sides.flatMap(([side, sign]) => {
          const x: Value = { operator: "*", left: sign, right: rail };
          return runs.map(({ run, from, to }) => ({
            id: `${side}${run}Rail`,
            radius: railDiameter / 2,
            from: from(x, { dimension: "handrail" }),
            to: to(x, { dimension: "handrail" }),
            color: "#111111",
          }));
        }),
      ),
    ],
    connections: [
      ...landings.connections,
      ...runs.filter(({ run }) => run !== "incline").map(
        ({ run, from }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension> => ({
          parent: from(0, -drop),
          child: { part: `${run}Steps`, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    sites: touching([
      ...(["lowerLanding", "upperLanding"] as const).map(
        (id) =>
          ({
            id,
            kind: "surface",
            at: { part: id, align: { y: "max" } },
            width,
            depth: landing,
          }) as const,
      ),
      ...sides.map(
        ([side]) =>
          ({
            id: `${side}Handrail`,
            kind: "handle",
            symmetry: "round",
            grip: "power",
            at: {
              part: `${side}lowerRail`,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            length: flat,
            aperture: railDiameter,
          }) as const,
      ),
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
