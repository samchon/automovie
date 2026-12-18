import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";

/**
 * The box a pole is planted in: a floor that slopes from the runway at the box's
 * front down to the stop board's foot, and the stop board from there up to the
 * zero line at the origin. Both are as wide as the box's mean, their inside
 * faces on those lines, and the socket lies at the foot.
 */
export function declarePoleVaultBox(
  values: Readonly<
    Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>
  >,
): Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeHighJump.Affordance>,
    "parts" | "sites"
  >
> {
  const drawn = values as Readonly<
    Record<AutoMovieArchetypeHighJump.Dimension, number>
  >;
  const { boxFloor } = drawn;
  // The plates take the mean of the box's front and end widths.
  const mean: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { boxWidth: 1 } },
        { factor: 0.5, powers: { boxEnd: 1 } },
      ],
    },
    drawn,
  );
  // The box lies back from the zero line and below the runway.
  const back: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { boxLength: 1 } }] },
    drawn,
  );
  const sunk: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { boxDepth: 1 } }] },
    drawn,
  );
  const front: IAutoMovieModelAnchor = {
    part: null,
    offset: { z: back },
  };
  // The floor's length along its slope from the front, at the box's depth.
  const foot: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: { part: null, offset: { y: sunk, z: back } },
      toward: { x: 0, y: 0, z: 1 },
      stop: { distance: boxFloor, from: front },
    },
  };
  function plate(
    id: string,
    from: IAutoMovieModelAnchor,
    to: IAutoMovieModelAnchor,
  ): IAutoMovieModelElement {
    return {
      id,
      color: "#4a4d52",
      shape: {
        type: "plate",
        width: mean,
        thickness: AutoMovieArchetypeHighJump.PLATE,
        from,
        to,
        lies: "below",
      },
    };
  }
  return {
    parts: [
      plate("box-floor", front, foot),
      plate("box-stop", foot, { part: null }),
    ],
    sites: [{ id: "box", kind: "socket", at: foot }],
  };
}
