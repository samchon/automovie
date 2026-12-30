import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { LOAD_UNITS } from "./LOAD_UNITS";

/** A load on the floor, held at both ends and stacked on its upper face. */
export function declareLoad(
  params: AutoMovieArchetypeLoad.IParams,
  seed: number | undefined,
  form: ILoadForm,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLoad.Affordance, Dimension> {
  const extent = (
    key: "length" | "height" | "depth",
  ): IAutoMovieModelLimit<Dimension> => ({
    ...authoredLimit<Dimension>("m", form.limits[key][1]),
    minimum: form.limits[key][0],
  });
  const ends = [
    { side: "left", out: 1 },
    { side: "right", out: -1 },
  ] as const;
  const corners = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "load",
    name: form.name,
    draw: {
      family: "load",
      units: LOAD_UNITS,
      seed,
      fixed: {
        length: params.length, height: params.height, depth: params.depth,
        mass: params.mass, load: params.load,
      },
      limits: {
        length: extent("length"),
        height: extent("height"),
        depth: extent("depth"),
        mass: authoredLimit<Dimension>("kg", form.limits.mass),
        load: form.load,
      },
    },
    parts: form.parts,
    connections: form.connections,
    sites: touching([
      ...ends.map((
        { side, out },
      ): Node<IAutoMovieModelSite<AutoMovieArchetypeLoad.Affordance>> => ({
        id: `${side}Grip`,
        symmetry: "none",
        at: {
          ...form.holds[side],
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length: form.held,
      })),
      {
        id: "top",
        // A crate stands on the lip of the one below.
        at: { part: null, offset: { y: quantity<Dimension>("height") } },
        extent: corners.map(([x, z]) => ({
          x: scaled(x, quantity<Dimension>("length")),
          y: 0,
          z: scaled(z, quantity<Dimension>("depth")),
        })),
      },
    ]),
    rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) },
    physics: { mass: form.mass, material: "composite", acoustic: form.acoustic },
  };
}
type Dimension = AutoMovieArchetypeLoad.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** What one kind of load is, beside the measures every load has. */
interface ILoadForm {
  name: string;
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];

  /** What each extent stays above, metres, and why; for `mass`, the reason alone. */
  limits: Record<"length" | "height" | "depth", readonly [IAutoMovieModelDeclaration.IExpression<never>, string]> & { mass: string };

  /** What the contents may weigh. */
  load: IAutoMovieModelLimit<Dimension>;

  /** Where two hands take it, at `+X` and at `-X`. */
  holds: Record<"left" | "right", Node<IAutoMovieModelAnchor>>;

  /** How much of each end a hand may take, metres. */
  held: Value;

  /** The whole with its contents. */
  mass: Value;
  acoustic: "wood" | "soft";
}
