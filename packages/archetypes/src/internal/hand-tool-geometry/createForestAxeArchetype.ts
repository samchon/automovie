import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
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
 * bar of its wood, which gives its diameter.
 *
 * @todo The handle of a forest axe is gently curved. The compiler sizes only a
 *   straight bar by its weight; a bar along a curve that takes its thickness
 *   from its weight replaces the straight handle.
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
  const held: IAutoMovieModelAnchor = {
    part: "shaft",
    facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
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
          type: "strut",
          radius: {
            after: ["head"],
            density: params.handleDensity ?? FOREST_AXE_HICKORY,
          },
          from: { part: null, offset: { y: edge } },
          to: { part: null, offset: { y: length } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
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
          kind: "surface",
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
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: held,
        grip: "two-hand",
        aperture: { part: "shaft" },
        length: difference<LongImplementDrawDimension>(length, edge),
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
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
