import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { HAND_SAW_COLORS } from "./HAND_SAW_COLORS";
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
  // An estimate: no saw's teeth were counted.
  { colors: chosen, teeth = 120, ...params }: AutoMovieArchetypeHandSaw.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandSaw.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...HAND_SAW_COLORS, ...chosen };
  const length = quantity<HandToolDrawDimension>("length");
  const blade = quantity<HandToolDrawDimension>("blade");
  const bladeWidth = quantity<HandToolDrawDimension>("bladeWidth");
  const gripDiameter = quantity<HandToolDrawDimension>("gripDiameter");
  const gripLength = quantity<HandToolDrawDimension>("gripLength");
  const sheet = quantity<HandToolDrawDimension>("sheet");
  const radius = scaled<HandToolDrawDimension>(0.5, gripDiameter);
  const cheek = scaled<HandToolDrawDimension>(0.5, quantity("cheekDiameter"));
  const inset = difference<HandToolDrawDimension>(
    scaled(0.5, gripLength),
    radius,
  );
  const front = scaled<HandToolDrawDimension>(0.5, bladeWidth);
  const gullet = difference<HandToolDrawDimension>(
    front,
    quantity("toothDepth"),
  );
  const back = scaled<HandToolDrawDimension>(-0.5, bladeWidth);
  const heel = scaled<HandToolDrawDimension>(-0.5, blade);
  const toothed: readonly Point[] = [
    { x: back, y: heel },
    { x: gullet, y: heel },
  ];
  type Scope = HandToolDrawDimension | IAutoMovieCountedGroup.Index<"tooth">;
  /** Each tooth peaks halfway from one gullet to the next. */
  const along = (step: number) => {
    const position = sum<Scope>(quantity("{tooth}"), step);
    const share = quotient<Scope>(position, quantity("{tooth.count}"));
    return scaled<Scope>(difference<Scope>(share, 0.5), blade);
  };
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "saw",
    draw: drawHandTool("saw", { ...params, teeth }, seed),
    groups: [
      {
        index: "tooth",
        count: {
          name: "teeth",
          value: teeth,
          least: 1,
          reason: "A cutting edge needs teeth.",
        },
        each: {
          outlines: {
            teeth: [
              { x: front, y: along(0.5) },
              { x: gullet, y: along(1) },
            ],
          },
        },
        atLast: {
          outlines: { teeth: [{ x: back, y: scaled(0.5, blade) }] },
        },
      },
    ],
    parts: [
      {
        id: "handle",
        shape: { type: "cylinder", radius, height: gripLength },
        color: colors.handle,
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
        color: colors.blade,
        opacity: 0,
        density: MATERIAL_DENSITIES.steel,
      },
      { ...extrudedPart("teeth", toothed, sheet, colors.blade), drawn: true },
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
            offset: { y: cheek, z: scaled(scaled<HandToolDrawDimension>(0.5, side), quantity("cheekSpacing")) },
          },
        },
        color: colors.handle,
        density: MATERIAL_DENSITIES.beech,
      })),
    ],
    // Both cheeks run into the handle and hold the plate between them.
    fits: [
      { parts: ["handle", "heelFront", "heelBack"], depth: radius },
      { parts: ["teeth", "heelFront", "heelBack"], depth: cheek },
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
        symmetry: "none",
        at: {
          part: "handle",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "face",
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
