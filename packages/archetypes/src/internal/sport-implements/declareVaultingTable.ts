import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeVaultingTable.Dimension;

/** Straight runs along the quarter ellipse of the nose. */
const NOSE_SIDES: number = 3;

/**
 * A padded top on one column over a heavy base plate. The top is level where the
 * hands come down and curves down toward the gymnast's run at -Z.
 */
export function declareVaultingTable(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeVaultingTable.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingTable.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const top = quantity<Dimension>("topThickness");
  const nose = quantity<Dimension>("noseLength");
  const drop = quantity<Dimension>("noseDrop");
  const steel: string = "#55595f";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vaultingTable",
    name: "vaulting table",
    draw,
    parts: [
      {
        id: "base",
        color: steel,
        density: params.frameDensity,
        shape: {
          type: "box",
          width,
          height: quantity<Dimension>("baseThickness"),
          depth: length,
        },
      },
      {
        id: "column",
        color: steel,
        density: params.frameDensity,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("columnDiameter")),
          from: { part: "base", align: { y: "max" } },
          to: { part: "top", align: { y: "min" } },
        },
      },
      {
        // Its side, +X along the run, as thick as the table is wide.
        id: "top",
        color: params.color ?? "#2f5d9e",
        shape: {
          type: "extrusion",
          depth: width,
          outer: [
            { x: scaled(-0.5, length), y: 0 },
            { x: scaled(0.5, length), y: 0 },
            { x: scaled(0.5, length), y: top },
            {
              center: { x: sum(scaled(-0.5, length), nose), y: difference(top, drop) },
              radii: { x: nose, y: drop },
              from: 90,
              to: 180,
              segments: NOSE_SIDES,
            },
          ],
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: {
          part: null,
          offset: { y: quantity<Dimension>("height") },
          turn: { y: -90 },
        },
        child: { part: "top", align: { y: "max" } },
      },
    ],
    relations: [
      { type: "apart", things: ["base"], from: ["top"] },
      { type: "on", things: ["column"], of: "base" },
      { type: "on", things: ["column"], of: "top" },
    ],
    sites: touching([
      {
        id: "surface",
        kind: "surface",
        at: {
          part: "top",
          align: { y: "max" },
          axes: "model",
          offset: { z: scaled(0.5, nose) },
        },
        width,
        depth: difference(length, nose),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
