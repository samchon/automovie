import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import type { ObstacleDimension } from "./ObstacleDimension";

/**
 * A laid bag, stepped on or over and lifted by the top edges of its ends. Its
 * four long edges are cut back, so that it lies and is stepped on by flat faces
 * narrower than itself.
 *
 * Held by its two ends, its middle sags as far as its author states.
 */
export function declareSandbag(
  params: AutoMovieArchetypeSandbag.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSandbag.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const edge = quantity<Dimension>("edge");
  const across = chamferedSection<Dimension>(
    "xy",
    0,
    scaled(0.5, width),
    scaled(0.5, height),
    edge,
  );
  const give = params.sag === undefined
    ? undefined
    : saggingBar<Dimension>({
        part: "sandbag",
        span: length,
        sag: quantity<Dimension>("sag"),
        about: { x: 0, y: 0, z: -1 },
      });
  const grasp = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "sandbag",
    name: "sandbag",
    draw,
    ...(give && { bends: [give.bend] }),
    rig: {
      symmetries: sidesAlike([["leftEnd", "rightEnd"]]),
      ...(give && { channels: give.channels }),
    },
    parts: [
      {
        id: "sandbag",
        color: params.colors?.bag ?? FIXTURE_COLORS.sandbag.bag,
        surface: "fabric",
        shape: {
          type: "loft",
          // The bag's section stands across its length, from one end to the other.
          outer: [-0.5, 0.5].map((end) =>
            across.map(({ x, y }) => ({ x: scaled(end, length), y, z: x })),
          ),
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "sandbag", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "sandbag", align: { y: "max" } },
        width: length,
        depth: difference(width, scaled(2, edge)),
      },
      {
        id: "edge",
        at: {
          part: "sandbag",
          align: { y: "max", z: "max" },
          offset: { z: scaled(-1, edge) },
        },
        length,
      },
      {
        id: "leftEnd",
        symmetry: "none",
        at: {
          part: "sandbag",
          align: { x: "max", y: "max" },
          facing: grasp,
        },
        length: width,
      },
      {
        id: "rightEnd",
        symmetry: "none",
        at: {
          part: "sandbag",
          align: { x: "min", y: "max" },
          facing: grasp,
        },
        length: width,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}

type Dimension = ObstacleDimension;
