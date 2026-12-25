import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { FIRE_HYDRANT_OUTLETS } from "./FIRE_HYDRANT_OUTLETS";
import { STREET_COLORS } from "./STREET_COLORS";

/**
 * A barrel under its operating nut with the outlets it has: a pumper nozzle toward
 * `+Z` and hose nozzles to the sides, all from the barrel's axis.
 */
export function declareFireHydrant(
  draw: IAutoMovieModelDraw<Dimension>,
  outlets: readonly AutoMovieArchetypeFireHydrant.Outlet[],
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    nutHeight?: number;
    nutTurn?: number;
    colors?: Readonly<Partial<Record<AutoMovieArchetypeFireHydrant.Colored, string>>>;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireHydrant.Affordance,
  Dimension
> {
  const colors: Readonly<Record<AutoMovieArchetypeFireHydrant.Colored, string>> = {
    ...STREET_COLORS.hydrant,
    ...params.colors,
  };
  const nut = quantity<Dimension>("nut");
  // As high as it is wide where its author states no height.
  const nutHeight =
    params.nutHeight === undefined ? nut : quantity<Dimension>("nutHeight");
  const axis: Anchor = {
    part: null,
    offset: { y: quantity<Dimension>("nozzleHeight") },
  };
  // Out of the round barrel's axis, so a nozzle joins the barrel all round it.
  const nozzles = outlets.map(
    (outlet): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => {
      const { part, axis: along, sign, bore, reach } = FIRE_HYDRANT_OUTLETS[outlet];
      return {
        id: part,
        color: colors.body,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>(bore)),
          from: axis,
          to: { ...axis, reach: { [along]: scaled(sign, quantity<Dimension>(reach)) } },
        },
      };
    },
  );
  const things: readonly string[] = nozzles.map(({ id }) => id);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hydrant",
    name: "fire hydrant",
    draw,
    relations: [
      { type: "on", things: ["nut"], of: "barrel" },
      ...(things.length === 0
        ? []
        : ([
            { type: "above", things },
            { type: "apart", things, from: ["nut"] },
          ] as const)),
    ],
    parts: [
      {
        id: "barrel",
        color: colors.body,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("diameter")),
          // Up to the operating nut.
          height: difference(quantity<Dimension>("height"), nutHeight),
        },
      },
      {
        id: "nut",
        color: colors.nut,
        shape: { type: "cylinder", radius: scaled(0.5, nut), height: nutHeight },
      },
      ...nozzles,
    ],
    // The nozzles start in the barrel's axis.
    fits: nozzles.length === 0
      ? []
      : [{ parts: ["barrel", ...things], depth: scaled(0.5, quantity<Dimension>("diameter")) }],
    connections: [
      {
        parent: { part: null },
        child: { part: "barrel", align: { y: "min" } },
      },
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "nut", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "nut",
        kind: "hinge",
        at: { part: "nut", align: { y: "max" } },
        carries: ["nut"],
        rides: null,
        travel:
          params.nutTurn === undefined
            ? undefined
            : quantity<Dimension>("nutTurn"),
      },
    ],
    sites: touching(
      outlets.map((id) => {
        const { part, axis: along, sign } = FIRE_HYDRANT_OUTLETS[id];
        return {
          id,
          at: {
            part,
            align: { y: "max" },
            axes: "model",
            facing: {
              out: { x: 0, y: 0, z: 0, [along]: sign },
              along: along === "x" ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
            },
          },
        } as const;
      }),
    ),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeStreetFixture.Dimension;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
