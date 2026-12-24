import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { seatLift } from "./seatLift";

/**
 * Adds the corner lift grips to the seats heavy enough to carry between people.
 *
 * {@link seatLift} says which edge the hands take.
 */
export function addSeatLifts(
  declaration: Declaration,
  form: AutoMovieArchetypeSeat.IForm,
  raised: boolean,
): Declaration {
  const slab = quantity<Dimension>("slab");
  const edge = quantity<Dimension>("gripInset");
  const corner = quantity<Dimension>("gripOffset");
  const board = quantity<Dimension>("board");
  const sites = (() => {
    switch (seatLift(form, raised)) {
      case "sides":
        return declareLiftSites<Dimension>({
          parts: {
            frontLeftLift: "seat",
            frontRightLift: "seat",
            rearLeftLift: "seat",
            rearRightLift: "seat",
          },
          along: "z",
          x: edge,
          z: corner,
          aperture: slab,
        });
      case "ends":
        return declareLiftSites<Dimension>({
          parts: {
            frontLeftLift: "seat",
            frontRightLift: "seat",
            rearLeftLift: "seat",
            rearRightLift: "seat",
          },
          along: "x",
          x: corner,
          z: edge,
          aperture: slab,
        });
      case "boards":
        return declareLiftSites<Dimension>({
          parts: {
            frontLeftLift: "board-front",
            frontRightLift: "board-front",
            rearLeftLift: "board-rear",
            rearRightLift: "board-rear",
          },
          along: "x",
          x: corner,
          z: scaled(0.5, board),
          aperture: board,
        });
      case undefined:
        return [];
    }
  })();
  return {
    ...declaration,
    sites: [...(declaration.sites ?? []), ...touching(sites)],
  };
}
type Dimension = AutoMovieArchetypeSeat.Dimension;

type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  Dimension
>;
