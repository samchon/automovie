import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BALL_BUILD_FORMS } from "./BALL_BUILD_FORMS";
import { BALL_BUILD_REBOUNDS } from "./BALL_BUILD_REBOUNDS";
import { BALL_COLOR } from "./BALL_COLOR";
import { drawBall } from "./drawBall";

/** Declare a ball or a puck, resting on the floor over the origin. */
export function createBall(
  params: AutoMovieArchetypeBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBall.Affordance, Dimension> {
  const { kind, restitution } = params;
  const form: AutoMovieArchetypeBall.IForm =
    params.form ??
      (kind === undefined ? { shape: "sphere" } : BALL_BUILD_FORMS[kind]);
  const { shape, material = "composite" } = form;
  const diameter = quantity<Dimension>("diameter");
  const length = quantity<Dimension>("length");
  const disc: boolean = shape === "disc";
  const rebound = kind === undefined ? undefined : BALL_BUILD_REBOUNDS[kind];
  const facing = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: kind === undefined ? "ball" : disc ? kind : `${kind} ball`,
    draw: drawBall(form, params, seed),
    parts: [
      {
        id: "ball",
        color: params.color ?? form.color ?? BALL_COLOR,
        ...(form.material === undefined ? {} : { surface: material }),
        shape: shaped(shape),
        ...(form.hollow !== true
          ? {}
          : { hollow: params.wall === undefined && form.wall === undefined ? true : quantity<Dimension>("wall") }),
      },
    ],
    stands: true,
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "ball", axes: "model", facing },
        aperture: disc ? length : diameter,
      },
      {
        // The highest point over its middle; on a long ball's own axes `y`
        // would run along the ball to its end.
        id: "top",
        at: { part: null, align: { x: "center", y: "max", z: "center" }, facing },
      },
      ...(disc
        ? [{
            id: "edge",
            at: {
              part: "ball",
              align: { z: "max" },
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: diameter,
            depth: length,
          } satisfies Site]
        : []),
    ] satisfies Site[]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material,
      acoustic: form.hard === true ? "plastic" : "soft",
      ...(form.rests === undefined ? {} : { rests: form.rests }),
      ...(restitution !== undefined
        ? { restitution }
        : rebound !== undefined
          ? { restitution: { type: "rebound" as const, drop: rebound.drop, rise: quantity<Dimension>("rebound") } }
          : form.restitution === undefined
            ? {}
            : { restitution: form.restitution }),
      ...(params.rolling === undefined ? {} : { outcome: { rolling: params.rolling } }),
    },
  };
}

type Dimension = AutoMovieArchetypeBall.Dimension;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeBall.Affordance>,
  Dimension
>;

/** A round body, one drawn out along X, or a disc lying flat. */
function shaped(
  shape: AutoMovieArchetypeBall.IForm["shape"],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>["shape"] {
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  switch (shape) {
    case "sphere":
      return { type: "sphere", radius };
    case "oval":
      return {
        type: "ellipsoid",
        radii: {
          x: scaled(0.5, quantity<Dimension>("length")),
          y: radius,
          z: radius,
        },
      };
    case "disc":
      return {
        type: "cylinder",
        radius,
        height: quantity<Dimension>("length"),
      };
  }
}
