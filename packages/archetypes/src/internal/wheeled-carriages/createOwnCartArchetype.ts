import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartBuild } from "./ICartBuild";
import { carryCartBody } from "./carryCartBody";
import { declareCart } from "./declareCart";
import { declareCartCabin } from "./declareCartCabin";
import { drawCartBody } from "./drawCartBody";
import { limitOwnCart } from "./limitOwnCart";
import { referOwnCart } from "./referOwnCart";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";
import { rollCartOnTwoAxles } from "./rollCartOnTwoAxles";

/**
 * A drawn carrier that its author states by its parts: how many axles it has, what
 * stands on them and what it is drawn by.
 */
export function createOwnCartArchetype(
  params: AutoMovieArchetypeCart.IOwnParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const { carrier } = params;
  const { rests, ground } = params;
  return declareCart(
    {
      kind: params.kind,
      name: params.name ?? "carrier",
      acoustic: "wood",
      rests: {
        ...(rests === undefined ? {} : { rests }),
        ...(ground === undefined ? {} : { ground }),
      },
      build: buildOwnCart(params),
      limits: limitOwnCart(params),
      reference: {
        ...referOwnCart(carrier, params.hood !== undefined),
        // The pole's end is the animals' where they are given.
        ...(params.animal !== undefined && carrier.axles === 1 && carrier.draught === "pole"
          ? { tongueHeight: undefined }
          : {}),
      },
      catalogue: {},
    },
    params,
    seed,
  );
}

function buildOwnCart(params: AutoMovieArchetypeCart.IOwnParams): ICartBuild {
  const { carrier, rests } = params;
  const spokes: number = params.spokes ?? 12;
  if (carrier.body === "cabin") return declareCartCabin(spokes, rests);
  const body = carryCartBody(carrier.body, carrier, params.hood);
  if (carrier.axles === 2)
    return rollCartOnTwoAxles(body, [spokes, spokes], rests);
  const { forms, constraints, ...fit } = drawCartBody(
    carrier.draught,
    body,
    params,
  );
  return {
    ...rollCartOnOneAxle(body, forms, { track: 1 }, spokes, constraints),
    ...fit,
  };
}
