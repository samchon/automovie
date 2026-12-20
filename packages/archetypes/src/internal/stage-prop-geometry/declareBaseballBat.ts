import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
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
  params: Pick<AutoMovieArchetypeBaseballBat.IParams, "id" | "location">,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBaseballBat.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBaseballBat.Affordance,
  AutoMovieArchetypeBaseballBat.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  type Dimension = AutoMovieArchetypeBaseballBat.Dimension;
  type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const thick = { operator: "*", left: 0.5, right: diameter } as const;
  const slim = { operator: "*", left: 0.5, right: handleDiameter } as const;
  const handle = { operator: "*", left: 0.3, right: length } as const;
  const barrel = { operator: "-", left: length, right: CLUB_BUILD_BARREL } as const;
  const rise = (k: number): Measure => ({
    operator: "-",
    left: { operator: "*", left: 0.3 + (0.7 * k) / 3, right: length },
    right: (CLUB_BUILD_BARREL * k) / 3,
  });
  const span = {
    operator: "min",
    left: CLUB_BUILD_HANDS,
    right: { operator: "-", left: handle, right: CLUB_BUILD_KNOB_LENGTH },
  } as const;
  const part = (share: number): Measure => ({ operator: "*", left: share, right: span });
  const half = part(0.5);
  const round = (
    id: string,
    radius: Measure,
    from: Measure,
    to: Measure,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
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
    at: Measure,
    length: Measure,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBaseballBat.Affordance>, Dimension> => ({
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
    type: "model",
    location: params.location,
    id: params.id ?? "club",
    name: "baseball bat",
    draw,
    parts: [
      round("knob", CLUB_BUILD_KNOB / 2, 0, CLUB_BUILD_KNOB_LENGTH),
      round("handle", slim, CLUB_BUILD_KNOB_LENGTH, handle),
      ...[1, 2, 3].map((k) =>
        round(
          `taper-${k}`,
          {
            operator: "+",
            left: { operator: "*", left: (4 - k) / 8, right: handleDiameter },
            right: { operator: "*", left: k / 8, right: diameter },
          },
          rise(k - 1),
          rise(k),
        ),
      ),
      round("barrel", thick, barrel, length),
    ],
    sites: [
      held("grip", "two-hand", half, span),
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
      held("primaryGrip", "power", part(0.75), half),
      held("supportGrip", "power", part(0.25), half),
    ],
    physics: { mass, material: "wood" },
  };
}
