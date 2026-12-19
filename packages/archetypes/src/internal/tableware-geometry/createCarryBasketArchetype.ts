import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { TRAY_CLEARANCE } from "./TRAY_CLEARANCE";
import { TRAY_GRIP } from "./TRAY_GRIP";
import { TRAY_WALL } from "./TRAY_WALL";
import { declareTrayWell } from "./declareTrayWell";
import { drawTray } from "./drawTray";

const WICKER: string = "#b08d57";

/** The middle of a wall's top edge, and the bar's end over it. */
const FRONT: IAutoMovieModelAnchor = {
  part: "wallFront",
  align: { y: "max" },
};
const BACK: IAutoMovieModelAnchor = { part: "wallBack", align: { y: "max" } };
const RISE = { y: TRAY_CLEARANCE };

const BAR: readonly IAutoMovieModelElement[] = [
  {
    id: "frontPost",
    shape: {
      type: "strut",
      radius: TRAY_GRIP / 2,
      from: FRONT,
      to: { ...FRONT, offset: RISE },
    },
    color: WICKER,
  },
  {
    id: "backPost",
    shape: {
      type: "strut",
      radius: TRAY_GRIP / 2,
      from: BACK,
      to: { ...BACK, offset: RISE },
    },
    color: WICKER,
  },
  {
    id: "handle",
    shape: {
      type: "strut",
      radius: TRAY_GRIP / 2,
      from: { ...BACK, offset: RISE },
      to: { ...FRONT, offset: RISE },
    },
    color: WICKER,
  },
];

/** A deep basket under a carrying bar on two posts. */
export function createCarryBasketArchetype(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCarryBasket.Affordance,
  AutoMovieArchetypeCarryBasket.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawTray("basket", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCarryBasket.Dimension, number>
  >;
  const well = declareTrayWell(width, depth, height, WICKER);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "basket",
    dimensions: dimensions.value,
    parts: [...well.parts, ...BAR],
    connections: well.connections,
    sites: [
      well.inside,
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: TRAY_GRIP,
        // The clear bar between the posts, which stand on the walls' middles.
        length: AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { depth: 1 } },
              { factor: -TRAY_WALL },
              { factor: -TRAY_GRIP },
            ],
          },
          { depth },
        ),
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
