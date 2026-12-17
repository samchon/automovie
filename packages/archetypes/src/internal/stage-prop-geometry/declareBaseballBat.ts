import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBaseballBat } from "../../sport/equipment/AutoMovieArchetypeBaseballBat";
import { CLUB_BUILD_BARREL } from "./CLUB_BUILD_BARREL";
import { CLUB_BUILD_HANDS } from "./CLUB_BUILD_HANDS";
import { CLUB_BUILD_KNOB } from "./CLUB_BUILD_KNOB";
import { CLUB_BUILD_KNOB_LENGTH } from "./CLUB_BUILD_KNOB_LENGTH";
import { CLUB_BUILD_SWEET } from "./CLUB_BUILD_SWEET";

/**
 * A wooden bat standing on its knob: the slender handle, three steps that widen
 * toward the barrel, and the barrel.
 *
 * Both hands hold the handle from the top of the knob, one above the other, and
 * never reach the first step.
 */
export function declareBaseballBat(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBaseballBat.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBaseballBat.Affordance,
  AutoMovieArchetypeBaseballBat.Dimension
> {
  const { length, diameter, handleDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeBaseballBat.Dimension, number>
    >;
  const thick: number = diameter / 2;
  const slim: number = handleDiameter / 2;
  const handle: number = 0.3 * length;
  const barrel: number = length - CLUB_BUILD_BARREL;
  const step: number = (barrel - handle) / 3;
  const span: number = Math.min(
    CLUB_BUILD_HANDS,
    handle - CLUB_BUILD_KNOB_LENGTH,
  );
  const round = (
    id: string,
    radius: number,
    from: number,
    to: number,
  ): IAutoMovieModelElement => ({
    id,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { y: from } },
      to: { part: null, offset: { y: to } },
    },
    color: "#c9a36b",
  });
  const held = (
    id: "grip" | "primaryGrip" | "supportGrip",
    grip: "two-hand" | "power",
    at: number,
    length: number,
  ): IAutoMovieModelSite<AutoMovieArchetypeBaseballBat.Affordance> => ({
    id,
    kind: "handle",
    symmetry: "round",
    at: {
      part: "handle",
      align: { y: "min" },
      offset: { y: at },
      facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
    },
    grip,
    aperture: handleDiameter,
    length,
  });
  return {
    id,
    name: "baseball bat",
    dimensions,
    parts: [
      round("knob", CLUB_BUILD_KNOB / 2, 0, CLUB_BUILD_KNOB_LENGTH),
      round("handle", slim, CLUB_BUILD_KNOB_LENGTH, handle),
      ...[1, 2, 3].map((k) =>
        round(
          `taper-${k}`,
          slim + ((thick - slim) * k) / 4,
          handle + (k - 1) * step,
          handle + k * step,
        ),
      ),
      round("barrel", thick, barrel, length),
    ],
    sites: [
      held("grip", "two-hand", span / 2, span),
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "barrel",
          align: { y: "max", z: "max" },
          offset: { y: -CLUB_BUILD_SWEET },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      held("primaryGrip", "power", 0.75 * span, span / 2),
      held("supportGrip", "power", 0.25 * span, span / 2),
    ],
    physics: { mass, material: "wood" },
  };
}
