import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/** The four corner grips of a piece of furniture two or more people lift. */
type LiftSite =
  | "frontLeftLift"
  | "frontRightLift"
  | "rearLeftLift"
  | "rearRightLift";

/**
 * One hook grip on the lower edge near each corner, taken from below. The frame
 * stands in the middle of the wrapped thickness with `+Y` down toward the hand.
 * Left is `+X`, front is `+Z`.
 *
 * @param props `parts` names what each grip holds. `along` is the axis the hand closes along: `z` on a
 *   side edge, `x` on a front or rear edge. `x` and `z` are the grip's distances
 *   in from that part's faces, metres. `aperture` is the thickness the fingers
 *   wrap. `length` is how much of the edge is free about each grip; when absent
 *   the edge is free as far as its corner.
 */
export function declareLiftSites<Dimension extends string>(props: {
  parts: Readonly<Record<LiftSite, string>>;
  along: "x" | "z";
  x: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  z: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  aperture: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  length?: IAutoMovieModelDeclaration.IBind<number, Dimension>;
}): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<LiftSite>,
  Dimension
>[] {
  return (
    [
      ["frontLeftLift", "max", "max"],
      ["frontRightLift", "min", "max"],
      ["rearLeftLift", "max", "min"],
      ["rearRightLift", "min", "min"],
    ] as const
  ).map(([id, side, end]) => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part: props.parts[id],
      align: { x: side, y: "min", z: end },
      offset: {
        x: scaled(side === "max" ? -1 : 1, props.x),
        y: scaled(0.5, props.aperture),
        z: scaled(end === "max" ? -1 : 1, props.z),
      },
      facing: {
        out: { x: 0, y: -1, z: 0 },
        along:
          props.along === "x" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 },
      },
    },
    grip: "hook",
    aperture: props.aperture,
    length: props.length ?? scaled(2, props.along === "x" ? props.x : props.z),
  }));
}
