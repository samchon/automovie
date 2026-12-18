import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBaseballBat } from "../../sport/equipment/AutoMovieArchetypeBaseballBat";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  const thick: number = sumArchetypeTerms([0.5, diameter]);
  const slim: number = sumArchetypeTerms([0.5, handleDiameter]);
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeBaseballBat.Dimension>[]
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      dimensions.values as Readonly<
        Record<AutoMovieArchetypeBaseballBat.Dimension, number>
      >,
    );
  const handle: number = sum({ factor: 0.3, powers: { length: 1 } });
  const barrel: number = sum(
    { factor: 1, powers: { length: 1 } },
    { factor: -CLUB_BUILD_BARREL },
  );
  // Where the `k`th of the three steps from the handle to the barrel ends.
  const rise = (k: number): number =>
    sum(
      { factor: 0.3 + (0.7 * k) / 3, powers: { length: 1 } },
      { factor: (-CLUB_BUILD_BARREL * k) / 3 },
    );
  // The two hands' run is the handle above the knob, and at most their own
  // width; `part` is that share of it.
  const part = (share: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 0.3 * share, powers: { length: 1 } },
          { factor: -CLUB_BUILD_KNOB_LENGTH * share },
        ],
        most: CLUB_BUILD_HANDS * share,
      },
      dimensions.values as Readonly<
        Record<AutoMovieArchetypeBaseballBat.Dimension, number>
      >,
    );
  const span: number = part(1);
  const half: number = part(0.5);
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
          sum(
            { factor: (4 - k) / 8, powers: { handleDiameter: 1 } },
            { factor: k / 8, powers: { diameter: 1 } },
          ),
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
