import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { BLANKET_BUILD } from "./BLANKET_BUILD";
import { drawBlanket } from "./drawBlanket";

type Affordance = AutoMovieArchetypeBlanket.Affordance;
type Dimension = AutoMovieArchetypeBlanket.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Both directions along an axis. */
const SIDES = [1, -1] as const;

/** Colours of the textiles. */
const COLOR: Readonly<Record<AutoMovieArchetypeBlanket.Kind, string>> = {
  throw: "#7c5a43",
  duvet: "#f1f1ee",
  quilt: "#6e8f8a",
};

/** A textile panel lying flat, its top edge toward `-Z`. */
export function createBlanketArchetype(
  params: AutoMovieArchetypeBlanket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...BLANKET_BUILD, ...params.build };
  // The rounded rim: the height from the middle layer and the inset from the
  // sides there, both as shares of the thickness.
  const rims = [
    { up: 0.5 * build.edge, inset: 0 },
    { up: 0.5 * build.shoulder.height, inset: build.shoulder.inset },
    { up: 0.5, inset: build.flat },
  ];
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const up = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 1, y: 0, z: 0 },
  } as const;

  /** A pinch of the rim at a side along X and at the top or bottom edge. */
  const pinch = (
    id: Affordance,
    x: 1 | 0 | -1,
    z: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part: "panel",
      axes: "model",
      offset: {
        x: mul(0.5 * x, width),
        y: mul(0.5 * build.edge, thickness),
        z: mul(0.5 * z, length),
      },
      facing: up,
    },
    grip: "precision",
    aperture: mul(build.edge, thickness),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "blanket",
    name: params.kind,
    draw: drawBlanket(params, build, seed),
    parts: [
      {
        // One solid, since the law that drapes a textile reads the frame of the
        // single part called panel.
        // @todo That law of the engine reads no measured cloth. Once it does, a
        // sheet with the kind's own fabric replaces the solid, and with it what
        // sets a throw, a duvet and a quilt apart.
        id: "panel",
        shape: {
          type: "convex",
          points: rims.flatMap((rim) =>
            SIDES.flatMap((x) =>
              SIDES.flatMap((y) =>
                SIDES.map((z) => ({
                  x: mul(
                    x,
                    sub(mul<Dimension>(0.5, width), mul(rim.inset, thickness)),
                  ),
                  y: mul<Dimension>(y * rim.up, thickness),
                  z: mul(
                    z,
                    sub(mul<Dimension>(0.5, length), mul(rim.inset, thickness)),
                  ),
                })),
              ),
            ),
          ),
        },
        massPer: { squareMetre: { dimension: "arealMass" }, across: "y" },
        color: COLOR[params.kind],
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
    sites: [
      pinch("topEdgeLeft", 1, -1),
      pinch("topEdgeCenter", 0, -1),
      pinch("topEdgeRight", -1, -1),
      pinch("bottomEdge", 0, 1),
      pinch("bottomLeftCorner", 1, 1),
      pinch("bottomRightCorner", -1, 1),
      {
        id: "centerDrape",
        kind: "surface",
        at: {
          part: "panel",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: up,
        },
        width: mul(0.5, width),
        depth: mul(0.5, length),
      },
      // The band a hand lays flat, half of it on either side of the fold's line.
      ...(params.fold === undefined
        ? []
        : [
            {
              id: "foldCenter",
              kind: "surface",
              at: {
                part: "panel",
                align: { x: "center", y: "max", z: "center" },
                axes: "model",
                offset: {
                  z: sub(
                    { dimension: "fold" },
                    mul<Dimension>(0.5, length),
                  ),
                },
                facing: up,
              },
              width: mul(0.5, width),
              depth: mul(0.1, length),
            } satisfies Node<IAutoMovieModelSite<Affordance>>,
          ]),
    ],
    physics: { material: "fabric" },
  };
}
