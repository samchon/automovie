import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A shaft standing on its point, with a cord grip about its centre of gravity.
 * It is thickest there and tapers through the rule's gauges to a metal head and
 * to the tail. Its two lengths meet at the centre of gravity, so the whole
 * balances where the rule places it. The cord weighs nothing.
 */
export function declareJavelin(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeJavelin.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.javelin, ...params.colors };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const balance = quantity<Dimension>("balance");
  const width = quantity<Dimension>("cordWidth");
  const head = quantity<Dimension>("headLength");
  const behind = difference(length, balance);
  const cord = sum(diameter, scaled<Dimension>(2, params.cordThickness));
  /** Radius where the shaft keeps this share of its thickest diameter. */
  const share = (
    of: AutoMovieArchetypeJavelin.Shape,
  ): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
    operator: "*",
    left: quantity<Dimension>(of),
    right: scaled(0.5, diameter),
  });
  const thickest = scaled(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "javelin",
    name: params.kind === undefined ? "javelin" : `${params.kind}'s javelin`,
    draw,
    parts: [
      {
        id: "head",
        color: colors.head,
        surface: "steel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, quantity<Dimension>("tip")) },
            { y: GAUGE, outer: share("nose") },
            { y: head, outer: share("headEnd") },
          ],
        },
      },
      {
        id: "shaft",
        color: colors.shaft,
        shape: {
          type: "tube",
          stations: [
            { y: head, outer: share("headEnd") },
            { y: scaled(0.5, balance), outer: share("front") },
            { y: balance, outer: thickest },
          ],
        },
      },
      {
        id: "tail",
        color: colors.shaft,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: thickest },
            { y: scaled(0.5, behind), outer: share("rear") },
            { y: difference(behind, GAUGE), outer: share("tail") },
            { y: behind, outer: scaled(0.5, quantity<Dimension>("end")) },
          ],
        },
      },
      {
        id: "cord",
        color: colors.cord,
        density: 0,
        shape: {
          type: "strut",
          radius: scaled(0.5, cord),
          from: {
            part: null,
            offset: { y: difference(balance, scaled(0.5, width)) },
          },
          to: { part: null, offset: { y: sum(balance, scaled(0.5, width)) } },
        },
      },
    ],
    // The cord is wound round the shaft where its halves meet.
    fits: [{ parts: ["shaft", "tail", "cord"], depth: scaled(0.5, cord) }],
    connections: [
      { parent: { part: null }, child: { part: "head" } },
      { parent: { part: null }, child: { part: "shaft" } },
      {
        parent: { part: null, offset: { y: balance } },
        child: { part: "tail" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "cord",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: cord,
        length: width,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      balance: {
        at: { part: null, offset: { y: balance } },
        against: ["tail"],
      },
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeJavelin.Dimension;

/**
 * How far from either end the rule gauges the taper, metres. The author states the
 * diameters there.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rules 38.7 to 38.13 javelin specifications.
 */
const GAUGE: number = 0.15;
