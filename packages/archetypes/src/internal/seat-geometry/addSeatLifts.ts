import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { FURNITURE_BOARD } from "../furniture-geometry/FURNITURE_BOARD";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  Dimension
>;

/** The grip line in from a slab's edge, metres: an authored finger depth. */
const EDGE: number = 0.03;

/** The middle of a grip in from the corner, metres, clear of a leg: authored. */
const CORNER: number = 0.1;

/**
 * Adds the corner lift grips to the seats heavy enough to carry between people.
 *
 * A bench is taken by the side edges of its slab. Arms close the sides of an
 * armchair and a sofa, so an armchair is taken by the front and rear edges of
 * its slab, and a sofa on feet by the boards under its front and rear. A sofa
 * flat on the floor has no edge a hand reaches under. One person moves a chair
 * or a stool alone.
 *
 * @param slab Thickness of the seat's slab, metres.
 */
export function addSeatLifts(
  declaration: Declaration,
  params: AutoMovieArchetypeSeat.IParams,
  slab: number,
): Declaration {
  const { kind } = params;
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
          x: EDGE,
          z: CORNER,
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
          x: CORNER,
          z: EDGE,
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
              x: CORNER,
              z: FURNITURE_BOARD / 2,
              aperture: FURNITURE_BOARD,
            });
      case "barStool":
      case "dining":
      case "office":
      case "stool":
        return [];
    }
  })();
  return { ...declaration, sites: [...(declaration.sites ?? []), ...sites] };
}
