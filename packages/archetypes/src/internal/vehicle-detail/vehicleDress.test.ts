import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";
import { test } from "vitest";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { crowned } from "../detail-forms/crowned";
import { dressModel } from "../detail-forms/dressModel";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { ribbed } from "../detail-forms/ribbed";
import { softPad } from "../detail-forms/softPad";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";
import { lens } from "./lens";

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "size">;
type Dresses = Readonly<Record<string, IDetailForm.Dress>>;

const side = (share: number) =>
  ({ operator: "*", left: share, right: { dimension: "size" } }) as const;

const box = (id: string, width: number, height: number, depth: number): Part => ({
  id, color: "#808080",
  shape: { type: "box", width: side(width), height: side(height), depth: side(depth) },
});

/** Side by side, each part in the dress that its name begins with. */
function wearing(
  dresses: Dresses,
  parts: readonly Part[],
): (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<never, "size"> {
  const rows = Object.entries(dresses).map(([name, dress]): IDetailForm.Row => [new RegExp(`^${name}-`), dress]);
  return ({ detail }) => dressModel<never, "size">({
    type: "model",
    id: "dressed",
    name: "dressed cells",
    draw: { family: "dressed", units: { size: "m" }, fixed: { size: 0.1 } },
    parts,
    connections: parts.slice(1).map(({ id }, i) => ({
      parent: { part: null, offset: { x: 2 * (i + 1) } },
      child: { part: id },
    })),
    physics: { density: 1000, material: "steel" },
  }, detail, rows);
}

const BOARDS: Dresses = {
  pad: softPad("y"),
  frame: framed("x"),
  field: framed("z", 0.12, true),
  pane: pane("z"),
  lens: lens("z"),
  sheet: ribbed("x", [[-0.5, -0.4], [0.1, 0.2]], [0]),
  roof: crowned("z", [0]),
};

const { bumper, cooler, ...fittings } = BODY_DRESS;

/** A cube and a box that is long along every axis in turn hold a dress at its narrowest. */
const cubes = (dresses: Dresses): readonly Part[] => Object.keys(dresses).flatMap((name) => [
  box(`${name}-cube`, 1, 1, 1), box(`${name}-wide`, 9, 1, 4), box(`${name}-high`, 1, 9, 4),
]);

test("boards and pads are closed and keep to their boxes", (): void => {
  const parts = cubes(BOARDS);
  assertDetailNear(wearing(BOARDS, parts), parts.map(({ id }) => id), 0.045);
});

test("body fittings are closed and keep to their boxes", (): void => {
  const parts = [...cubes(fittings), box("bumper-bar", 9, 1, 1), box("cooler-box", 9, 1, 9)];
  assertDetailNear(wearing(BODY_DRESS, parts), parts.map(({ id }) => id), 0.045);
});

test("wheels and grips are closed and keep to their cells", (): void => {
  const { disc, hub, railLower, railUpper, grip, foam, bar, eased, ...hollow } = WHEEL_DRESS;
  const parts = [
    ...Object.keys({ disc, hub, railLower, railUpper, grip, foam, bar, eased }).map((name): Part => ({
      id: `${name}-solid`, color: "#808080", shape: { type: "cylinder", radius: side(2), height: 0.2 },
    })),
    // One tube stands on its lower end and one lies about its middle.
    ...Object.keys(hollow).flatMap((name) => [0, -0.1].map((low): Part => ({
      id: `${name}-tube${low}`, color: "#808080",
      shape: {
        type: "tube",
        stations: [low, low + 0.2].map((y) => ({ y, outer: side(2), inner: side(1) })),
      },
    }))),
  ];
  assertDetailNear(wearing(WHEEL_DRESS, parts), parts.map(({ id }) => id), 0.05);
});
