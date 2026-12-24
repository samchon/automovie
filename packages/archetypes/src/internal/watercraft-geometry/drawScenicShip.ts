import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { openLaws } from "../authored-measures/openLaws";
import { SCENIC_SHIP_REFERENCE } from "./SCENIC_SHIP_REFERENCE";
import { SCENIC_SHIP_UNITS } from "./SCENIC_SHIP_UNITS";
import { listShipConstraints } from "./listShipConstraints";
import { listShipLaws } from "./listShipLaws";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** The four sizes that every author states. */
const CHIEF: readonly AutoMovieArchetypeScenicShip.ChiefDimension[] = [
  "length",
  "beam",
  "draft",
  "freeboard",
];

/**
 * A ship's sizes: its author's, and for the others the kind's authored ones,
 * most of which follow the hull.
 */
export function drawScenicShip(
  params: AutoMovieArchetypeScenicShip.IParams,
  benches: number,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "scenic ship",
    units: SCENIC_SHIP_UNITS,
    seed,
    fixed: params,
    constraints: listShipConstraints(params.kind, benches),
    choices: {
      kind: {
        value: params.kind,
        options: {
          oared: form("oared", params),
          squareSail: form("squareSail", params),
          wheelhouse: form("wheelhouse", params),
        },
      },
    },
  };
}

/** A kind's authored sizes and the laws of those that its hull gives. */
function form(
  kind: AutoMovieArchetypeScenicShip.Kind,
  params: AutoMovieArchetypeScenicShip.IParams,
): IAutoMovieModelOption<Dimension> {
  const stated: Readonly<Partial<Record<Dimension, number>>> = params;
  const laws = listShipLaws(kind, stated.mass !== undefined);
  const limits: Limits = Object.fromEntries(
    CHIEF.map((key) => [key, positive(key)]),
  );
  const fixed: Partial<Record<Dimension, number>> = {};
  for (
    const [key, size] of
    Object.entries(SCENIC_SHIP_REFERENCE[kind]) as [Dimension, number][]
  ) {
    // A sail hangs flat where no wind fills it.
    limits[key] =
      key === "sailBelly"
        ? { minimum: 0, maximum: null, unit: "m", source: "The wind fills a sail ahead of its yard." }
        : positive(key);
    if (stated[key] === undefined) fixed[key] = size;
  }
  if (stated.mass !== undefined) limits.mass = positive("mass");
  for (const key of Object.keys(laws) as Dimension[])
    if (key !== "keelWidth" && stated[key] !== undefined)
      limits[key] =
        key === "helmAt"
          ? { minimum: null, maximum: null, unit: "m", source: "The helm stands anywhere along the ship." }
          : positive(key);
  return { limits, fixed, laws: openLaws<Dimension>(stated, laws) };
}

function positive(key: Dimension): IAutoMovieModelLimit<Dimension> {
  return authoredLimit<Dimension>(
    SCENIC_SHIP_UNITS[key],
    `The ship has a ${key}.`,
  );
}
