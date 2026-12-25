import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IShipForm } from "./IShipForm";
import { SCENIC_SHIP_FORMS } from "./SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_UNITS } from "./SCENIC_SHIP_UNITS";
import { listShipConstraints } from "./listShipConstraints";
import { listShipLaws } from "./listShipLaws";
import { referShip } from "./referShip";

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
 * A ship's sizes: its author's, and for the others the estimated ones of its
 * form, most of which follow the hull.
 */
export function drawScenicShip(
  params: AutoMovieArchetypeScenicShip.IParams,
  form: IShipForm,
  benches: number,
  build: AutoMovieArchetypeScenicShip.IBuild,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "scenic ship",
    units: SCENIC_SHIP_UNITS,
    seed,
    fixed: params,
    constraints: listShipConstraints(form, benches, build),
    choices: {
      kind: {
        value: params.kind,
        options: {
          oared: optionOf(SCENIC_SHIP_FORMS.oared.form, params),
          squareSail: optionOf(SCENIC_SHIP_FORMS.squareSail.form, params),
          wheelhouse: optionOf(SCENIC_SHIP_FORMS.wheelhouse.form, params),
          ...(params.kind === "own" ? { own: optionOf(form, params) } : {}),
        },
      },
    },
  };
}

/** A form's estimated sizes and the laws of those that its hull gives. */
function optionOf(
  form: IShipForm,
  params: AutoMovieArchetypeScenicShip.IParams,
): IAutoMovieModelOption<Dimension> {
  const stated: Readonly<Partial<Record<Dimension, number>>> = params;
  const laws = listShipLaws(form, stated.mass !== undefined);
  const limits: Limits = Object.fromEntries(
    CHIEF.map((key) => [key, positive(key)]),
  );
  const fixed: Partial<Record<Dimension, number>> = {};
  for (
    const [key, size] of
    Object.entries(referShip(form)) as [Dimension, number][]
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
  return { limits, fixed, laws };
}

function positive(key: Dimension): IAutoMovieModelLimit<Dimension> {
  return authoredLimit<Dimension>(
    SCENIC_SHIP_UNITS[key],
    `The ship has a ${key}.`,
  );
}
