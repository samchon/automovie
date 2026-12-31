import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelPoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { CLOTHES_HANGER_BUILD } from "./CLOTHES_HANGER_BUILD";
import { GARMENT_STORAGE_COLORS } from "./GARMENT_STORAGE_COLORS";
import { drawGarmentStorage } from "./drawGarmentStorage";

/** A shaped wooden clothes hanger with a bent wire hook and a trouser bar. */
export function createClothesHangerArchetype(
  params: AutoMovieArchetypeGarmentStorage.IClothesHangerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { arm: rows, flat, support } = { ...CLOTHES_HANGER_BUILD, ...params.build };
  const painted = { ...GARMENT_STORAGE_COLORS, ...params.colors };
  /** Corners of an arm's section, as shares of its half sizes. */
  const round = [
    { y: -1, z: scaled<Dimension>(-1, flat.across) },
    { y: -1, z: flat.across },
    { y: scaled<Dimension>(-1, flat.up), z: 1 },
    { y: flat.up, z: 1 },
    { y: 1, z: flat.across },
    { y: 1, z: scaled<Dimension>(-1, flat.across) },
    { y: flat.up, z: -1 },
    { y: scaled<Dimension>(-1, flat.up), z: -1 },
  ];
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const stock = { dimension: "stock" } as const;
  const hookHeight = { dimension: "hookHeight" } as const;
  const hookWire = { dimension: "hookWire" } as const;
  const hookRadius = { dimension: "hookRadius" } as const;
  const halfWidth = scaled(0.5, width);
  const barY = scaled(0.5, stock);
  const wireRadius = scaled(0.5, hookWire);
  const jointY = difference(height, hookHeight);
  // The neck rises above the joint, bends out to the curl's side and rises into
  // the curl, whose highest point stands over the neck. Each arc ends one step of 15
  // degrees before the next one begins, on whose first point it would end.
  const curlY = difference(difference(height, hookRadius), wireRadius);
  const neckY = sum(jointY, scaled(0.5, hookRadius));
  const bend = scaled(0.5, hookRadius);
  const rise = scaled(0.5, difference(curlY, neckY));

  const arm = (
    id: string,
    side: 1 | -1,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "loft",
      outer: rows.map(({ out, fall, joint, tip }): readonly Point[] =>
        round.map(({ y, z }) => ({
          x: scaled<Dimension>(scaled<Dimension>(side, out), halfWidth),
          y: sum(
            difference(jointY, scaled(fall, difference(jointY, barY))),
            scaled(
              scaled<Dimension>(0.5, y),
              sum(scaled(joint, { dimension: "shoulderStock" }), scaled(tip, stock)),
            ),
          ),
          z: scaled<Dimension>(scaled<Dimension>(0.5, z), thickness),
        })),
      ),
    },
    color: painted.hanger,
  });
  const shoulder = (
    id: "leftShoulder" | "rightShoulder",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    at: {
      part,
      station: {
        section: sum<Dimension>(support, 0.5),
        angle: 0,
        axes: [
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ],
      },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "garmentStorage",
    name: "clothes hanger",
    draw: drawGarmentStorage(params, seed),
    // The bar ends in the shoulders' tips, and the hook starts in their joint.
    fits: [
      { parts: ["shoulder-left", "shoulder-right", "trouser-bar"], depth: barY },
      { parts: ["shoulder-left", "shoulder-right", "hook"], depth: wireRadius },
    ],
    parts: [
      arm("shoulder-left", 1),
      arm("shoulder-right", -1),
      {
        id: "trouser-bar",
        shape: {
          type: "strut",
          radius: barY,
          from: { part: null, offset: { x: difference(stock, halfWidth), y: barY } },
          to: { part: null, offset: { x: difference(halfWidth, stock), y: barY } },
        },
        color: painted.hanger,
      },
      {
        id: "hook",
        shape: {
          type: "path",
          radius: wireRadius,
          round: true,
          points: [
            { x: 0, y: jointY, z: 0 },
            {
              center: { x: bend, y: neckY },
              radii: { x: bend, y: rise },
              from: 180,
              to: 105,
              segments: 5,
            },
            {
              center: { x: bend, y: curlY },
              radii: { x: bend, y: rise },
              from: 270,
              to: 345,
              segments: 5,
            },
            {
              center: { x: 0, y: curlY },
              radii: { x: hookRadius, y: hookRadius },
              from: 0,
              to: 180,
              segments: 24,
            },
          ],
        },
        surface: "steel",
        color: painted.hook,
      },
    ],
    sites: touching([
      {
        id: "hook",
        at: {
          part: "hook",
          station: { arc: 2, angle: 90 },
          axes: "model",
          offset: { y: scaled(-1, wireRadius) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      shoulder("leftShoulder", "shoulder-left"),
      shoulder("rightShoulder", "shoulder-right"),
      {
        id: "trouserBar",
        symmetry: "round",
        at: {
          part: "trouser-bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: barY,
        length: difference(width, scaled(4, stock)),
      },
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftShoulder", "rightShoulder"],
      ]),
    },
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
type Affordance = AutoMovieArchetypeGarmentStorage.Affordance;
type Dimension = AutoMovieArchetypeGarmentStorage.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>;
