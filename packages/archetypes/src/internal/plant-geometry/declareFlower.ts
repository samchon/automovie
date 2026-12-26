import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { scaled } from "../authored-measures/scaled";

/**
 * An upright stem to a bloom of rays under a disc, tilted toward `+Z` with the
 * back of its rays reaching `height`, and kite-shaped leaves round the stem's
 * foot.
 */
export function declareFlower(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  form: Readonly<AutoMovieArchetypeFlower.IForm>,
  colors: Readonly<Record<AutoMovieArchetypeFlower.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFlower.Affordance, Dimension> {
  const {
    leaves,
    disc,
    discThickness,
    rayThickness,
    stemRadius,
    leafThickness,
    leafWidth,
    leafWidest,
    leafRise,
  } = form;
  const height: Expr = { dimension: "height" };
  const bloom: Expr = { dimension: "bloom" };
  const leaf: Expr = { dimension: "leaf" };
  const half: Expr = scaled(0.5 * leafWidth, leaf);
  const mirrored: Expr = scaled(-0.5 * leafWidth, leaf);
  const widest: Expr = scaled(leafWidest, leaf);
  const radius: Expr = { dimension: "radius" };
  const centre: Expr = scaled(0.5 * disc, bloom);
  const stem: Expr = {
    operator: "-",
    left: height,
    right: { dimension: "rise" },
  };
  return {
    type: "model",
    location,
    id: id ?? "flower",
    name: "flower",
    draw,
    relations: [{ type: "on", things: ["disc"], of: "rays" }],
    parts: [
      {
        id: "stem",
        color: colors.stem,
        shape: {
          type: "cylinder",
          radius: stemRadius,
          height: stem,
        },
      },
      {
        id: "rays",
        color: colors.rays,
        shape: { type: "cylinder", radius, height: rayThickness },
      },
      {
        id: "disc",
        color: colors.disc,
        shape: {
          type: "cylinder",
          radius: centre,
          height: discThickness,
        },
      },
      {
        id: "leaf",
        color: colors.leaf,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: stemRadius },
            { x: half, y: widest },
            { x: 0, y: leaf },
            { x: mirrored, y: widest },
          ],
          depth: leafThickness,
        },
      },
    ],
    repeats: [{ parts: ["leaf"], course: { type: "circle" }, count: leaves }],
    connections: [
      { parent: { part: null }, child: { part: "stem", align: { y: "min" } } },
      {
        parent: {
          part: "stem",
          align: { y: "max" },
          turn: { x: { dimension: "tilt" } },
        },
        child: { part: "rays", align: { y: "min" } },
      },
      {
        parent: { part: "rays", align: { y: "max" } },
        child: { part: "disc", align: { y: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "leaf", align: { z: "max" }, turn: { x: leafRise - 90 } },
      },
    ],
    fits: [{ parts: ["stem", "rays"], depth: stemRadius }],
    joints: [
      {
        id: "stem",
        kind: "hinge",
        at: {
          part: "stem",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["stem"],
        rides: null,
        travel: 90,
        reverse: 90,
      },
    ],
    bends: [
      {
        id: "stemBend",
        part: "stem",
        about: { x: 1, y: 0, z: 0 },
        turn: STEM_TURN,
        longest: { operator: "/", left: stem, right: 1 << STEM_HALVINGS },
        halvings: STEM_HALVINGS,
        held: "first",
        carries: ["rays", "disc"],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}

/** Total angle the stem bows along its height in either direction, degrees (estimated). */
const STEM_TURN: number = 90;

/** Authored fineness: four links follow the bow of a flower stem. */
const STEM_HALVINGS: number = 2;
type Dimension = AutoMovieArchetypeFlower.Dimension;

type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
