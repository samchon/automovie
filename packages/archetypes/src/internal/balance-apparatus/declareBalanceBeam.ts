import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A beam along Z, widest at the middle of its depth, on two floor stands.
 *
 * A pad of the beam's own section closes either end within the beam's length.
 * Each stand is a base across the beam, a post under it and a slanting brace on
 * either side of the post.
 */
export function declareBalanceBeam(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBalanceBeam.Dimension>,
  params: Pick<AutoMovieArchetypeBalanceBeam.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const sectionDepth = { dimension: "sectionDepth" } as const;
  const sectionWidth = { dimension: "sectionWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const base = quantity<AutoMovieArchetypeBalanceBeam.Dimension>("baseHeight");
  const padding = quantity<AutoMovieArchetypeBalanceBeam.Dimension>("padding");
  const baseWidth = quantity<AutoMovieArchetypeBalanceBeam.Dimension>(
    "baseWidth",
  );
  const postWidth = quantity<AutoMovieArchetypeBalanceBeam.Dimension>(
    "postWidth",
  );
  const brace = scaled(
    0.5,
    quantity<AutoMovieArchetypeBalanceBeam.Dimension>("brace"),
  );
  const tall = {
    operator: "-",
    left: { operator: "-", left: height, right: sectionDepth },
    right: base,
  } as const;
  const stands = [
    {
      name: "back",
      side: -0.5,
      z: scaled(
        -0.5,
        quantity<AutoMovieArchetypeBalanceBeam.Dimension>("stands"),
      ),
    },
    {
      name: "front",
      side: 0.5,
      z: scaled(
        0.5,
        quantity<AutoMovieArchetypeBalanceBeam.Dimension>("stands"),
      ),
    },
  ] as const;
  const outline: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelOutlinePoint, AutoMovieArchetypeBalanceBeam.Dimension
  >[] = [
    { x: scaled(-0.5, width), y: scaled(0.5, sectionDepth) },
    { x: scaled(0.5, width), y: scaled(0.5, sectionDepth) },
    { x: scaled(0.5, sectionWidth), y: 0 },
    { x: scaled(0.5, width), y: scaled(-0.5, sectionDepth) },
    { x: scaled(-0.5, width), y: scaled(-0.5, sectionDepth) },
    { x: scaled(-0.5, sectionWidth), y: 0 },
  ];
  return {
    type: "model", location: params.location, id: params.id ?? "balanceBeam",
    name: "balance beam",
    draw,
    parts: [
      {
        id: "beam",
        color: "#ccaa79",
        shape: {
          type: "extrusion",
          outer: outline,
          depth: difference(length, scaled(2, padding)),
        },
      },
      ...stands.map((
        { name },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBalanceBeam.Dimension> => ({
        id: `pad-${name}`,
        color: "#b08a58",
        surface: "foam",
        shape: { type: "extrusion", outer: outline, depth: padding },
      })),
      ...stands.flatMap((
        { name },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBalanceBeam.Dimension>[] => [
        {
          id: `foot-${name}`,
          color: "#484e5b",
          shape: { type: "box", width: baseWidth, height: base, depth: quantity("baseDepth") },
        },
        {
          id: `stand-${name}`,
          color: "#636d82",
          shape: {
            type: "box",
            width: postWidth,
            height: tall,
            depth: quantity("postDepth"),
          },
        },
        ...([["left", 1], ["right", -1]] as const).map(
          (
            [way, side],
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBalanceBeam.Dimension> => ({
            id: `brace-${name}-${way}`,
            color: "#636d82",
            shape: {
              type: "strut",
              radius: brace,
              // From a brace's own thickness inside the end of the base into the post's middle.
              from: {
                part: `foot-${name}`,
                align: { y: "max" },
                offset: { x: scaled(side, difference(scaled(0.5, baseWidth), sum(brace, brace))) },
              },
              to: { part: `stand-${name}` },
            },
          }),
        ),
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "beam", align: { y: "max" } },
      },
      ...stands.map(({ name, side }) => ({
        parent: { part: "beam", align: { z: side > 0 ? "max" as const : "min" as const } },
        child: { part: `pad-${name}`, align: { z: side > 0 ? "min" as const : "max" as const } },
      })),
      ...stands.flatMap(({ name, z }) => [
        {
          parent: {
            part: "beam",
            align: { y: "min" as const },
            offset: { z },
          },
          child: { part: `stand-${name}`, align: { y: "max" as const } },
        },
        {
          parent: { part: `stand-${name}`, align: { y: "min" as const } },
          child: { part: `foot-${name}`, align: { y: "max" as const } },
        },
      ]),
    ],
    sites: touching([
      {
        id: "surface",
        kind: "surface",
        at: { part: "beam", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    relations: [
      { type: "apart", things: ["foot-back"], from: ["foot-front"] },
      ...stands.map(({ name }) => ({ type: "on", things: [`stand-${name}`], of: `foot-${name}` } as const)),
      // A brace ends wholly in its post.
      ...stands.map(({ name }) => ({
        type: "inside",
        things: (["left", "right"] as const).map((way) => ({ part: `brace-${name}-${way}`, end: "y-max" } as const)),
        of: `stand-${name}`,
      } as const)),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
