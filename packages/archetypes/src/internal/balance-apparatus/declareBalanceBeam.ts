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
import { BALANCE_COLORS } from "./BALANCE_COLORS";

/**
 * A beam along Z, widest at the middle of its depth, on two floor stands.
 *
 * A pad of the beam's own section closes either end within the beam's length.
 * Each stand is a base across the beam, a post under it and a slanting brace on
 * either side of the post.
 */
export function declareBalanceBeam(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBalanceBeam.Dimension>,
  params: Pick<AutoMovieArchetypeBalanceBeam.IParams, "location" | "id" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const colors = { ...BALANCE_COLORS.balanceBeam, ...params.colors };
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
        color: colors.beam,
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
        color: colors.pads,
        surface: "foam",
        shape: { type: "extrusion", outer: outline, depth: padding },
      })),
      ...stands.flatMap((
        { name },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBalanceBeam.Dimension>[] => [
        {
          id: `foot-${name}`,
          color: colors.feet,
          shape: { type: "box", width: baseWidth, height: base, depth: quantity("baseDepth") },
        },
        {
          id: `stand-${name}`,
          color: colors.stands,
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
            color: colors.stands,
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
    // Both braces end in the middle of their post.
    fits: stands.map(({ name }) => ({
      parts: [`foot-${name}`, `stand-${name}`, `brace-${name}-left`, `brace-${name}-right`],
      depth: { operator: "max" as const, left: brace, right: scaled(0.5, quantity("postDepth")) },
    })),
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
        id: "top",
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
