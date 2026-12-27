import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { SCREWDRIVER_COLORS } from "./SCREWDRIVER_COLORS";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A screwdriver, its butt on the origin and its steel shank toward `+Y`.
 *
 * The shank thins to a core over the point, and one or two tapering blades across
 * it enter a slotted or a crossed screw.
 */
export function createScrewdriverArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeScrewdriver.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScrewdriver.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...SCREWDRIVER_COLORS, ...chosen };
  const blade = quantity<HandToolDrawDimension>("blade");
  const shank = quantity<HandToolDrawDimension>("shankDiameter");
  const thickness = quantity<HandToolDrawDimension>("tipThickness");
  const cross: boolean = (params.tip ?? "cross") === "cross";
  const handle = declareToolHandle(
    difference(quantity("length"), blade),
    colors.handle,
    {
      round: true,
      density: MATERIAL_DENSITIES.acetal,
    },
  );
  const blades = (cross ? (["tip", "tipAcross"] as const) : (["tip"] as const)).map(
    (id, index) => ({
      part: {
        ...sectionBar<HandToolDrawDimension>(
          id,
          [
            { y: 0, width: shank, depth: thickness },
            {
              y: quantity("tipLength"),
              width: quantity("tipWidth"),
              depth: quantity("tipEdge"),
            },
          ],
          colors.shank,
        ),
        density: MATERIAL_DENSITIES.steel,
      },
      connection: {
        parent: {
          part: "shank",
          align: { y: "max" as const },
          turn: { y: 90 * index },
        },
        child: { part: id, align: { y: "max" as const } },
      },
    }),
  );
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "screwdriver",
    draw: drawHandTool("screwdriver", params, seed),
    parts: [
      handle.part,
      {
        id: "shank",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, shank) },
            {
              y: difference(blade, quantity("tipLength")),
              outer: scaled(0.5, shank),
            },
            // The core stays inside the blades.
            { y: blade, outer: scaled(0.5, quantity("tipEdge")) },
          ],
        },
        color: colors.shank,
        density: MATERIAL_DENSITIES.steel,
      },
      ...blades.map(({ part }) => part),
    ],
    // The blades cross each other and the shank's core.
    fits: [{ parts: ["shank", ...blades.map(({ part }) => part.id)], depth: scaled(0.5, shank) }],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "shank", align: { y: "min" } },
      },
      ...blades.map(({ connection }) => connection),
    ],
    sites: touching([
      handle.site,
      {
        id: "face",
        holds: { turnY: { type: "open" } },
        symmetry: "round",
        at: { part: "shank", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
