import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { ITextilePanel } from "../yielding-parts/ITextilePanel";
import { sheetOf } from "../yielding-parts/sheetOf";
import { BLANKET_BUILD } from "./BLANKET_BUILD";
import { BLANKET_COLORS } from "./BLANKET_COLORS";
import { drawBlanket } from "./drawBlanket";

type Affordance = AutoMovieArchetypeBlanket.Affordance;
type Dimension = AutoMovieArchetypeBlanket.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Both directions along an axis. */
const SIDES = [1, -1] as const;

/**
 * A textile panel lying flat, its top edge toward `-Z`. A measured cloth is limp
 * and nothing holds it.
 */
export function createBlanketArchetype(
  params: AutoMovieArchetypeBlanket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...BLANKET_BUILD, ...params.build };
  // The rounded rim: the height from the middle layer and the inset from the
  // sides there, both as shares of the thickness.
  const rims = [
    { up: scaled<never>(0.5, build.edge), inset: 0 },
    { up: scaled<never>(0.5, build.shoulder.height), inset: build.shoulder.inset },
    { up: 0.5, inset: build.flat },
  ];
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  /** What lies flat of the top face, between its rounded rims. */
  const flat = (side: typeof width | typeof length) =>
    difference<Dimension>(side, scaled<Dimension>(scaled<never>(2, build.flat), thickness));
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
    symmetry: "none",
    at: {
      part: "panel",
      axes: "model",
      offset: {
        x: scaled<Dimension>(scaled<never>(0.5, x), width),
        y: scaled<Dimension>(scaled<never>(0.5, build.edge), thickness),
        z: scaled<Dimension>(scaled<never>(0.5, z), length),
      },
      facing: up,
    },
    aperture: scaled(build.edge, thickness),
  });
  const panel: ITextilePanel<Dimension>["part"] = {
    id: "panel",
    shape: {
      type: "convex",
      points: rims.flatMap((rim) =>
        SIDES.flatMap((x) =>
          SIDES.flatMap((y) =>
            SIDES.map((z) => ({
              x: scaled(
                x,
                difference(scaled<Dimension>(0.5, width), scaled(rim.inset, thickness)),
              ),
              y: scaled<Dimension>(scaled<never>(y, rim.up), thickness),
              z: scaled(
                z,
                difference(scaled<Dimension>(0.5, length), scaled(rim.inset, thickness)),
              ),
            })),
          ),
        ),
      ),
    },
    massPer: { squareMetre: { dimension: "arealMass" }, across: "y" },
    color: params.color ?? BLANKET_COLORS[params.kind],
    ...sheetOf(params.sheet, "z", ["topEdge"]),
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "blanket",
    name: params.kind,
    draw: drawBlanket(params, build, seed),
    parts: [panel],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
    sites: touching([
      pinch("leftTopEdge", 1, -1),
      pinch("topEdge", 0, -1),
      pinch("bottomEdge", 0, 1),
      pinch("bottomLeftCorner", 1, 1),
      {
        id: "centerDrape",
        at: {
          part: "panel",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: up,
        },
        width: flat(width),
        depth: flat(length),
      },
      // The band a hand lays flat, half of it on either side of the fold's line.
      ...(params.fold === undefined
        ? []
        : [
            {
              id: "foldCenter",
              at: {
                part: "panel",
                align: { x: "center", y: "max", z: "center" },
                axes: "model",
                offset: {
                  z: difference(
                    { dimension: "fold" },
                    scaled<Dimension>(0.5, length),
                  ),
                },
                facing: up,
              },
              width: flat(width),
              depth: scaled(build.foldBand, length),
            } satisfies Node<IAutoMovieModelSite<Affordance>>,
          ]),
    ]),
    mirrors: [{
      id: "sides",
      pairs: { leftTopEdge: "rightTopEdge", bottomLeftCorner: "bottomRightCorner" },
    }],
    physics: { material: "fabric" },
  };
}
