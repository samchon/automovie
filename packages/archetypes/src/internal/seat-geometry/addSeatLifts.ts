import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  Dimension
>;

/**
 * Adds the corner lift grips to the seats heavy enough to carry between people.
 *
 * A bench is taken by the side edges of its slab. Arms close the sides of an
 * armchair and a sofa, so an armchair is taken by the front and rear edges of
 * its slab, and a sofa on feet by the boards under its front and rear. A sofa
 * flat on the floor has no edge a hand reaches under. One person moves a chair
 * or a stool alone.
 */
export function addSeatLifts(
  declaration: Declaration,
  params: AutoMovieArchetypeSeat.IParams,
): Declaration {
  const { kind } = params;
  const slab = quantity<Dimension>("slab");
  const edge = quantity<Dimension>("gripInset");
  const corner = quantity<Dimension>("gripOffset");
  const board = quantity<Dimension>("board");
  const sites = (() => {
    switch (kind) {
      case "bench":
      case "backlessBench":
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
      case "armchair":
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
      case "sofa":
        return params.footHeight === undefined
          ? []
          : declareLiftSites<Dimension>({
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
      case "barStool":
      case "dining":
      case "office":
      case "stool":
        return [];
    }
  })();
  return {
    ...declaration,
    sites: [...(declaration.sites ?? []), ...touching(sites)],
  };
}
