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

/**
 * A barrel under its operating nut, with the pumper nozzle toward `+Z` and a
 * hose nozzle to either side, all three from the barrel's axis.
 */
export function declareFireHydrant(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    nutHeight?: number;
    nutTurn?: number;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireHydrant.Affordance,
  Dimension
> {
  const nut = quantity<Dimension>("nut");
  // As high as it is wide where its author states no height.
  const nutHeight =
    params.nutHeight === undefined ? nut : quantity<Dimension>("nutHeight");
  const hose = quantity<Dimension>("hoseReach");
  const axis: Anchor = {
    part: null,
    offset: { y: quantity<Dimension>("nozzleHeight") },
  };
  /** A nozzle out of the round barrel's axis, so the two join all round it. */
  const nozzle = (
    id: string,
    bore: Value,
    reach: Readonly<Partial<Record<"x" | "z", Value>>>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    color: RED,
    shape: {
      type: "strut",
      radius: scaled(0.5, bore),
      from: axis,
      to: { ...axis, reach },
    },
  });
  const nozzles = [
    nozzle("pumper", quantity<Dimension>("pumperBore"), {
      z: quantity<Dimension>("pumperReach"),
    }),
    nozzle("hose-left", quantity<Dimension>("hoseBore"), { x: hose }),
    nozzle("hose-right", quantity<Dimension>("hoseBore"), {
      x: scaled(-1, hose),
    }),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hydrant",
    name: "fire hydrant",
    draw,
    relations: [
      { type: "on", things: ["nut"], of: "barrel" },
      { type: "above", things: ["pumper", "hose-left", "hose-right"] },
      {
        type: "apart",
        things: ["pumper", "hose-left", "hose-right"],
        from: ["nut"],
      },
    ],
    parts: [
      {
        id: "barrel",
        color: RED,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("diameter")),
          // Up to the operating nut.
          height: difference(quantity<Dimension>("height"), nutHeight),
        },
      },
      {
        id: "nut",
        color: "#8a8d91",
        shape: { type: "cylinder", radius: scaled(0.5, nut), height: nutHeight },
      },
      ...nozzles,
    ],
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
        kind: "knob",
        at: { part: "nut", align: { y: "max" } },
        carries: ["nut"],
        rides: null,
        travel:
          params.nutTurn === undefined
            ? undefined
            : quantity<Dimension>("nutTurn"),
      },
    ],
    sites: touching([
      {
        id: "pumper",
        kind: "socket",
        at: {
          part: "pumper",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseLeft",
        kind: "socket",
        at: {
          part: "hose-left",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseRight",
        kind: "socket",
        at: {
          part: "hose-right",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeStreetFixture.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

const RED: string = "#c8102e";
