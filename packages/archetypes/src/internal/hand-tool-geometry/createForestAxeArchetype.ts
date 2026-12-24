import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A forest axe standing on its head, the edge toward `+Z` and the poll set back
 * from the back of the handle by the measured inset. The head thins from its
 * cheeks to the edge.
 *
 * The head has its read mass. The handle weighs the rest of the axe as a round
 * bar of its wood, which gives its diameter. It curves by the stated `bow`, its
 * middle toward the edge.
 */
export function createForestAxeArchetype(
  params: AutoMovieArchetypeForestAxe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeForestAxe.Affordance,
  LongImplementDrawDimension
> {
  const length = quantity<LongImplementDrawDimension>("length");
  const edge = quantity<LongImplementDrawDimension>("edge");
  const headLength = quantity<LongImplementDrawDimension>("headLength");
  const thick = quantity<LongImplementDrawDimension>("headThickness");
  const bow = quantity<LongImplementDrawDimension>("bow");
  const handle = difference<LongImplementDrawDimension>(length, edge);
  const held: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelAnchor,
    LongImplementDrawDimension
  > = {
    part: null,
    offset: { y: sum(edge, scaled(0.5, handle)), z: bow },
    facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
  };
  return {
    id: params.id ?? "longTool",
    type: "model",
    location: params.location,
    name: "forestAxe",
    draw: drawLongImplement("forestAxe", params, seed),
    parts: [
      {
        // Along local Y from the poll to the edge, local Z down.
        ...sectionBar<LongImplementDrawDimension>(
          "head",
          [
            { y: 0, width: thick, depth: edge },
            { y: scaled(CHEEK, headLength), width: thick, depth: edge },
            { y: headLength, width: quantity("bitThickness"), depth: edge },
          ],
          "#6c7076",
        ),
        mass: quantity("headMass"),
      },
      {
        id: "shaft",
        shape: {
          type: "extrusion",
          // Its weight sizes this circle.
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: 0.015, y: 0.015 },
              from: 0,
              to: 360,
            },
          ],
          course: {
            along: {
              points: [
                { x: 0, y: 0, z: 0 },
                { x: 0, y: scaled(0.5, handle), z: bow },
                { x: 0, y: handle, z: 0 },
              ],
            },
          },
          weight: {
            after: ["head"],
            density: params.handleDensity ?? FOREST_AXE_HICKORY,
          },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: edge } }, child: { part: "shaft" } },
      {
        parent: {
          part: "shaft",
          align: { y: "min", z: "min" },
          offset: { z: scaled(-1, quantity("pollInset")) },
          turn: { x: 90 },
          axes: "model",
        },
        child: { part: "head", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      ...(["face", "edge", "strike"] as const).map(
        (
          id,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeForestAxe.Affordance>, LongImplementDrawDimension> => ({
          id,
          direction: "normal",
          at: {
            part: "head",
            align: { y: "max" },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
            axes: "model",
          },
          width: edge,
        }),
      ),
      {
        id: "tip",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        id: "shaft",
        symmetry: "round",
        materialPart: "shaft",
        at: held,
        grip: "two-hand",
        aperture: { part: "shaft" },
        length: handle,
      },
      {
        id: "grip",
        symmetry: "round",
        materialPart: "shaft",
        at: held,
        grip: "power",
        aperture: { part: "shaft" },
      },
    ]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}

/** The share of the head's length its cheeks stay thick over, from the poll. */
const CHEEK: number = 0.35;
