import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/** The four corner grips of a piece of furniture two or more people lift. */
export type LiftSite =
  | "frontLeftLift"
  | "frontRightLift"
  | "rearLeftLift"
  | "rearRightLift";

/** Free length a hand takes of an edge, metres: an authored hand breadth. */
const HAND: number = 0.1;

/**
 * One hook grip under each corner, held from below. The hand closes along the
 * end edge, `+Z`. Left is `+X`, front is `+Z`.
 *
 * @param props `left` and `right` name the part whose underside each side
 *   grips. `side` is the distance of the grip line in from the outer side face,
 *   metres; absent, the line runs down the middle of the part. `end` is the
 *   distance of its middle in from the front or rear face, metres. `aperture`
 *   is the thickness the fingers close on.
 */
export function declareLiftSites<Dimension extends string>(props: {
  left: string;
  right: string;
  side?: number;
  end: number;
  aperture: IAutoMovieModelSite.Size;
}): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<LiftSite>,
  Dimension
>[] {
  return (
    [
      ["frontLeftLift", props.left, "max", "max"],
      ["frontRightLift", props.right, "min", "max"],
      ["rearLeftLift", props.left, "max", "min"],
      ["rearRightLift", props.right, "min", "min"],
    ] as const
  ).map(([id, part, x, z]) => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part,
      align: { x: props.side === undefined ? "center" : x, y: "min", z },
      offset: {
        ...(props.side === undefined
          ? {}
          : { x: x === "max" ? -props.side : props.side }),
        z: z === "max" ? -props.end : props.end,
      },
      facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "hook",
    aperture: props.aperture,
    length: HAND,
  }));
}
