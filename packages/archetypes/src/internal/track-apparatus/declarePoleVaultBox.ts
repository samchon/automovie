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
  plateThickness: number,
): Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeHighJump.Affordance, AutoMovieArchetypeHighJump.Dimension>,
    "parts" | "sites"
  >
> {
  const boxFloor = { dimension: "boxFloor" } as const;
  // The plates take the mean of the box's front and end widths.
  const mean = ({ operator: "+", left: { operator: "*", left: { dimension: "boxWidth" }, right: 0.5 }, right: { operator: "*", left: { dimension: "boxEnd" }, right: 0.5 } } as const);
  // The box lies back from the zero line and below the runway.
  const back = ({ operator: "*", left: { dimension: "boxLength" }, right: -1 } as const);
  const sunk = ({ operator: "*", left: { dimension: "boxDepth" }, right: -1 } as const);
  const front: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeHighJump.Dimension> = {
    part: null,
    offset: { z: back },
  };
  // The floor's length along its slope from the front, at the box's depth.
  const foot: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeHighJump.Dimension> = {
    part: null,
    cast: {
      from: { part: null, offset: { y: sunk, z: back } },
      toward: { x: 0, y: 0, z: 1 },
      stop: { distance: boxFloor, from: front },
    },
  };
  function plate(
    id: string,
    from: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeHighJump.Dimension>,
    to: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeHighJump.Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeHighJump.Dimension> {
    return {
      id,
      color: "#4a4d52",
      shape: {
        type: "plate",
        width: mean,
        thickness: plateThickness,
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
