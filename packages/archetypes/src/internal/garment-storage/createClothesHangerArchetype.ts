import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelPoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { drawGarmentStorage } from "./drawGarmentStorage";

type Affordance = AutoMovieArchetypeGarmentStorage.Affordance;
type Dimension = AutoMovieArchetypeGarmentStorage.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>;

/**
 * Sections of a shaped arm from the joint to its tip: the share of the half
 * width, the share of the fall and the arm's height as shares of its height at
 * the joint and of the stock at its tip. The curve of a shoulder, authored.
 */
const ARM = [
  { out: 0, fall: 0, joint: 1, tip: 0 },
  { out: 0.2, fall: 0.08, joint: 0.86, tip: 0.14 },
  { out: 0.4, fall: 0.24, joint: 0.71, tip: 0.29 },
  { out: 0.6, fall: 0.46, joint: 0.5, tip: 0.5 },
  { out: 0.8, fall: 0.72, joint: 0.29, tip: 0.71 },
  { out: 0.95, fall: 0.94, joint: 0, tip: 1 },
  { out: 1, fall: 1, joint: 0, tip: 0.6 },
] as const;

/** Corners of an arm's rounded section, as shares of its half sizes. */
const ROUND = [
  { y: -1, z: -0.45 },
  { y: -1, z: 0.45 },
  { y: -0.55, z: 1 },
  { y: 0.55, z: 1 },
  { y: 1, z: 0.45 },
  { y: 1, z: -0.45 },
  { y: 0.55, z: -1 },
  { y: -0.55, z: -1 },
] as const;

/** A shaped wooden clothes hanger with a bent wire hook and a trouser bar. */
export function createClothesHangerArchetype(
  params: AutoMovieArchetypeGarmentStorage.IClothesHangerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const stock = { dimension: "stock" } as const;
  const hookHeight = { dimension: "hookHeight" } as const;
  const hookWire = { dimension: "hookWire" } as const;
  const hookRadius = { dimension: "hookRadius" } as const;
  const halfWidth = mul(0.5, width);
  const barY = mul(0.5, stock);
  const wireRadius = mul(0.5, hookWire);
  const jointY = sub(height, hookHeight);
  // The neck rises above the joint, bends out to the curl's side and rises into
  // the curl, whose highest point stands over the neck.
  const curlY = sub(sub(height, hookRadius), wireRadius);
  const neckY = add(jointY, mul(0.5, hookRadius));
  const bend = mul(0.5, hookRadius);
  const rise = mul(0.5, sub(curlY, neckY));

  const arm = (
    id: string,
    side: 1 | -1,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "loft",
      outer: ARM.map(({ out, fall, joint, tip }): readonly Point[] =>
        ROUND.map(({ y, z }) => ({
          x: mul(side * out, halfWidth),
          y: add(
            sub(jointY, mul(fall, sub(jointY, barY))),
            mul(
              0.5 * y,
              add(mul(joint, { dimension: "shoulderStock" }), mul(tip, stock)),
            ),
          ),
          z: mul(0.5 * z, thickness),
        })),
      ),
    },
    color: "#b08a60",
  });
  const shoulder = (
    id: "leftShoulder" | "rightShoulder",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    at: {
      part,
      station: {
        section: 2.5,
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
    parts: [
      arm("shoulder-left", 1),
      arm("shoulder-right", -1),
      {
        id: "trouser-bar",
        shape: {
          type: "strut",
          radius: barY,
          from: { part: null, offset: { x: sub(stock, halfWidth), y: barY } },
          to: { part: null, offset: { x: sub(halfWidth, stock), y: barY } },
        },
        color: "#b08a60",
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
        color: "#9aa0a6",
      },
    ],
    sites: touching([
      {
        id: "hook",
        at: {
          part: "hook",
          station: { arc: 2, angle: 90 },
          axes: "model",
          offset: { y: mul(-1, wireRadius) },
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
        length: sub(width, mul(4, stock)),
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
