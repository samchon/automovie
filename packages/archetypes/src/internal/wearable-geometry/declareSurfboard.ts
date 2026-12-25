import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { SURFBOARD_COLORS } from "./SURFBOARD_COLORS";

/**
 * A board as three solids: the level deck, widest at its middle, and the nose and
 * the tail that narrow, thin and bend up from it, each through the width a foot
 * from its end. Fins, where it has any, stand under the tail.
 */
export function declareSurfboard(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSurfboard.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const tip = quantity<Dimension>("tipThickness");
  const deckLength = quantity<Dimension>("deckLength");
  const deckWidth = quantity<Dimension>("deckWidth");
  const round = quantity<Dimension>("railRound");
  const level = scaled(0.5, deckLength);
  const end = scaled(0.5, length);
  const measured = difference(end, quantity<Dimension>("gauge"));
  const { fins = "none" } = params;
  const colors = { ...SURFBOARD_COLORS, ...params.colors };
  const has = (dimension: AutoMovieArchetypeSurfboard.Place): boolean =>
    params[dimension] !== undefined;
  // One outline across the board: its width, its underside's height and its
  // thickness there. The rail's round thins with the board.
  const section = (
    z: Measure,
    across: Measure,
    rise: Measure,
    thick: Measure,
    cut: Measure,
  ) =>
    chamferedSection<Dimension>(
      "xy",
      z,
      scaled(0.5, across),
      scaled(0.5, thick),
      cut,
      {
        x: 0,
        other: sum(rise, scaled(0.5, thick)),
      },
    );
  const thinned = quantity<Dimension>("gaugeThickness");
  const nose = [
    section(
      scaled(-1, end),
      quantity<Dimension>("tipWidth"),
      quantity<Dimension>("noseRocker"),
      tip,
      quantity<Dimension>("tipRound"),
    ),
    section(
      scaled(-1, measured),
      quantity<Dimension>("noseWidth"),
      quantity<Dimension>("noseRise"),
      thinned,
      quantity<Dimension>("gaugeRound"),
    ),
    section(
      scaled(-1, level),
      quantity<Dimension>("frontWidth"),
      0,
      thickness,
      round,
    ),
  ];
  const middle = [
    section(
      scaled(-1, level),
      quantity<Dimension>("frontWidth"),
      0,
      thickness,
      round,
    ),
    section(0, width, 0, thickness, round),
    section(level, quantity<Dimension>("rearWidth"), 0, thickness, round),
  ];
  const tail = [
    section(level, quantity<Dimension>("rearWidth"), 0, thickness, round),
    section(
      measured,
      quantity<Dimension>("tailWidth"),
      quantity<Dimension>("tailRise"),
      thinned,
      quantity<Dimension>("gaugeRound"),
    ),
    section(
      end,
      quantity<Dimension>("tailBlock"),
      quantity<Dimension>("tailRocker"),
      tip,
      quantity<Dimension>("tipRound"),
    ),
  ];
  const base = scaled(
    0.5,
    fins === "none" ? 0 : quantity<Dimension>("finBase"),
  );
  const row = [
    ...(fins === "side" || fins === "none"
      ? []
      : [{ id: "fin-middle", x: 0 as Measure, inset: "finInset" as const }]),
    ...(fins === "side" || fins === "thruster"
      ? ([1, -1] as const).map((side) => ({
          id: side > 0 ? "fin-right" : "fin-left",
          x: scaled(side * 0.5, quantity<Dimension>("sideFinSpacing")),
          inset: "sideFinInset" as const,
        }))
      : []),
  ];
  const patch = (
    id: Affordance,
    offset: { readonly x?: Measure; readonly z?: Measure },
    size: { readonly width: Measure; readonly depth: Measure },
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    at: { part: "board", align: { y: "max" }, offset },
    ...size,
  });
  const foot = { width: deckWidth, depth: quantity<Dimension>("footLength") };
  const palm = {
    width: quantity<Dimension>("palmWidth"),
    depth: quantity<Dimension>("palmLength"),
  };
  const palmAt = (side: number) => ({
    x: scaled(side * 0.5, quantity<Dimension>("palmSpacing")),
    z: scaled(-1, quantity<Dimension>("palmAhead")),
  });
  const palms: boolean = has("palmAhead") || has("palmSpacing");
  const patches: readonly Node<IAutoMovieModelSite<Affordance>>[] = [
    patch("deck", {}, { width: deckWidth, depth: deckLength }),
    ...(has("proneBehind")
      ? [
          patch(
            "prone",
            { z: quantity<Dimension>("proneBehind") },
            { width: deckWidth, depth: quantity<Dimension>("trunkLength") },
          ),
        ]
      : []),
    ...(palms
      ? [patch("leftPalm", palmAt(-1), palm), patch("rightPalm", palmAt(1), palm)]
      : []),
    ...(has("frontFoot")
      ? [patch("frontStance", { z: scaled(-1, quantity<Dimension>("frontFoot")) }, foot)]
      : []),
    ...(has("rearFoot")
      ? [patch("rearStance", { z: quantity<Dimension>("rearFoot") }, foot)]
      : []),
  ];
  const relations: Node<IAutoMovieModelRelation<Affordance>>[] = [
    {
      type: "on",
      things: [
        { site: "deck" },
        ...(has("proneBehind") ? [{ site: "prone" as const }] : []),
        ...(palms
          ? [{ site: "leftPalm" as const }, { site: "rightPalm" as const }]
          : []),
        ...(has("frontFoot") ? [{ site: "frontStance" as const }] : []),
        ...(has("rearFoot") ? [{ site: "rearStance" as const }] : []),
      ],
      of: "board",
    },
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "surfboard",
    name: "surfboard",
    draw,
    parts: [
      { id: "board", shape: { type: "loft", outer: middle }, color: colors.board },
      { id: "nose", shape: { type: "loft", outer: nose }, color: colors.board },
      { id: "tail", shape: { type: "loft", outer: tail }, color: colors.board },
      ...row.map(
        ({ id }): Node<IAutoMovieModelElement> => ({
          id,
          color: colors.fins,
          mass: quantity<Dimension>("finMass"),
          shape: {
            type: "extrusion",
            // Along the board toward its tail and down, its root sunk in the
            // board.
            outer: [
              { x: scaled(-1, base), y: scaled(-1, quantity<Dimension>("finRoot")) },
              { x: base, y: scaled(-1, quantity<Dimension>("finRoot")) },
              { x: base, y: 0 },
              {
                x: sum(difference(quantity<Dimension>("finSweep"), base), quantity<Dimension>("finTip")),
                y: quantity<Dimension>("finHeight"),
              },
              {
                x: difference(quantity<Dimension>("finSweep"), base),
                y: quantity<Dimension>("finHeight"),
              },
              { x: scaled(-1, base), y: 0 },
            ],
            depth: quantity<Dimension>("finThickness"),
          },
        }),
      ),
    ],
    // Each fin's root is sunk in the board.
    fits: row.length === 0
      ? []
      : [{ parts: ["tail", ...row.map(({ id }) => id)], depth: quantity<Dimension>("finRoot") }],
    connections: row.map(
      ({ id, x, inset }): Node<IAutoMovieModelConnection> => ({
        // The frame on the underside has `+Y` down and `+Z` toward the nose.
        parent: {
          part: "tail",
          cast: {
            from: {
              part: null,
              offset: {
                x,
                y: scaled(-1, length),
                z: difference(difference(end, quantity<Dimension>(inset)), base),
              },
            },
            toward: { x: 0, y: 1, z: 0 },
          },
          facing: {
            out: { x: 0, y: -1, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
          axes: "model",
        },
        child: { part: id },
      }),
    ),
    sites: touching([
      ...patches,
      {
        id: "rail",
        symmetry: "none",
        at: {
          part: "board",
          align: { x: "max" },
          offset: { y: scaled(0.5, thickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
      },
      // The nose points to `-Z`, so the surfer's left is `-X`. A rail's lower
      // line is the edge where its round begins.
      {
        id: "leftRail",
        at: {
          part: "board",
          align: { x: "min" },
          offset: { y: round },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length: deckLength,
      },
      {
        id: "rightRail",
        at: {
          part: "board",
          align: { x: "max" },
          offset: { y: round },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length: deckLength,
      },
    ]),
    relations,
    rig: {
      symmetries: sidesAlike([
        ["leftRail", "rightRail"],
        ...(palms ? ([["leftPalm", "rightPalm"]] as const) : []),
      ]),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeSurfboard.Dimension;
type Affordance = AutoMovieArchetypeSurfboard.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
