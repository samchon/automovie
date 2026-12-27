import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_HARNESS_LIMITS } from "./CART_HARNESS_LIMITS";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";
import { CART_LIMITS } from "./CART_LIMITS";
import { CART_MASS_LIMIT } from "./CART_MASS_LIMIT";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Limits = NonNullable<IAutoMovieModelDraw<Dimension>["limits"]>;

/** The sizes without which a body has no outline. */
const BODY: Readonly<Record<AutoMovieArchetypeCart.OpenBody, readonly Dimension[]>> = {
  bench: ["seatHeight"],
  bed: ["length", "width", "bedDepth"],
  chest: ["length"],
  platform: ["floorWidth", "floorDepth", "railHeight"],
};

/** What the author of a carrier without a read model states. */
export function limitOwnCart(
  params: AutoMovieArchetypeCart.IOwnParams,
): Limits {
  const { carrier } = params;
  if (carrier.body === "cabin")
    return {
      ...CART_LIMITS.carriage,
      ...lengths([
        "length", "width", "height", "wheelbase", "wheelDiameter", "frontWheelDiameter",
      ]),
    };
  const shared: Limits = {
    mass: CART_MASS_LIMIT,
    ...lengths(["wheelDiameter", "track", ...BODY[carrier.body]]),
  };
  if (carrier.axles === 2)
    return {
      ...shared,
      ...lengths([
        "frontWheelDiameter",
        "wheelbase",
        "poleLength",
        // The floor ahead of the seat reaches over the front axle.
        ...(carrier.body === "bench" ? (["footRoom"] as const) : []),
      ]),
    };
  switch (carrier.draught) {
    case "harness":
      return {
        ...shared,
        ...CART_HARNESS_LIMITS,
        ...lengths([params.shaftLength === undefined ? "clearance" : "shaftLength"]),
      };
    case "hands":
      return {
        ...shared,
        ...lengths(["gripHeight", "gripLength", "shaftSpacing", "shaftLength"]),
      };
    case "pole":
      return { ...shared, ...lengths(["poleLength"]) };
  }
}

function lengths(keys: readonly Dimension[]): Limits {
  return Object.fromEntries(keys.map((key) => [key, CART_LENGTH_LIMIT]));
}
