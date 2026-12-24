import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { HAND_TOOL_TEETH } from "./HAND_TOOL_TEETH";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { drawHandTool } from "./drawHandTool";

/**
 * A hand saw, its blade along `+Y` with the teeth toward `+Z`.
 *
 * The grip runs across the heel, square to the line from the grip to the middle
 * of the tooth line (the hang), so the fist thrusts along that line. Two cheeks
 * join it to the blade's root.
 */
export function createHandSawArchetype(
  params: AutoMovieArchetypeHandSaw.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandSaw.Affordance,
  HandToolDrawDimension
> {
  const length = quantity<HandToolDrawDimension>("length");
  const blade = quantity<HandToolDrawDimension>("blade");
  const bladeWidth = quantity<HandToolDrawDimension>("bladeWidth");
  const gripDiameter = quantity<HandToolDrawDimension>("gripDiameter");
  const gripLength = quantity<HandToolDrawDimension>("gripLength");
  const sheet = quantity<HandToolDrawDimension>("sheet");
  const radius = scaled<HandToolDrawDimension>(0.5, gripDiameter);
  // A cheek is half as thick as the grip it runs into.
  const cheek = scaled<HandToolDrawDimension>(0.25, gripDiameter);
  const inset = difference<HandToolDrawDimension>(
    scaled(0.5, gripLength),
    radius,
  );
  const teeth: number = params.teeth ?? HAND_TOOL_TEETH;
  const front = scaled<HandToolDrawDimension>(0.5, bladeWidth);
  const gullet = difference<HandToolDrawDimension>(
    front,
    quantity("toothDepth"),
  );
  /** A place along the tooth line, as a share of the blade from its heel. */
  const along = (share: number) => scaled<HandToolDrawDimension>(
    share - 0.5,
    blade,
  );
  const toothed: readonly Point[] = [
    { x: scaled(-0.5, bladeWidth), y: along(0) },
    { x: gullet, y: along(0) },
    ...Array.from({ length: teeth }, (_, tooth): readonly Point[] => [
      { x: front, y: along((tooth + 0.5) / teeth) },
      { x: gullet, y: along((tooth + 1) / teeth) },
    ]).flat(),
    { x: scaled(-0.5, bladeWidth), y: along(1) },
  ];
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "saw",
    draw: drawHandTool("saw", params, seed),
    parts: [
      {
        id: "handle",
        shape: { type: "cylinder", radius, height: gripLength },
        color: WOOD,
        density: MATERIAL_DENSITIES.beech,
      },
      {
        // Weighs and touches for the toothed plate drawn in its place.
        id: "blade",
        shape: {
          type: "box",
          width: sheet,
          height: blade,
          depth: bladeWidth,
        },
        color: "#b9bcc0",
        opacity: 0,
        density: MATERIAL_DENSITIES.steel,
      },
      { ...extrudedPart("teeth", toothed, sheet, "#b9bcc0"), drawn: true },
      ...([
        { id: "heelFront", side: 1 },
        { id: "heelBack", side: -1 },
      ] as const).map(({ id, side }) => ({
        id,
        shape: {
          type: "strut" as const,
          radius: cheek,
          from: { part: "handle", offset: { y: scaled(side, inset) } },
          to: {
            part: "blade",
            align: { y: "min" as const },
            offset: { y: cheek, z: scaled(side / 3, bladeWidth) },
          },
        },
        color: WOOD,
        density: MATERIAL_DENSITIES.beech,
      })),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "blade", align: { y: "max" } },
      },
      {
        // The outline's `+X` is the tooth line's side.
        parent: { part: "blade", turn: { y: -90 } },
        child: { part: "teeth" },
      },
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, difference(length, blade)) },
          facing: {
            out: {
              x: 0,
              y: scaled(-0.5, bladeWidth),
              z: scaled(0.5, length),
            },
          },
        },
        child: { part: "handle" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "face",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "blade",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        length: blade,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Point = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  HandToolDrawDimension
>;

const WOOD: string = "#8a5a35";
