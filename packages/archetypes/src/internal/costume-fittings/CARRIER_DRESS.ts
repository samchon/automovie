import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { strapForm } from "../detail-forms/strapForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** A domed head that shows on both faces of a strap, its size told in the strap's thickness. */
const stud = (up: number, wide: number): IDetailForm.IPiece => ({
  dress: turnedForm(
    [
      [0, 0],
      [0.8, 0],
      [1, 0.2],
      [1, 0.8],
      [0.8, 1],
      [0, 1],
    ],
    "x",
  ),
  size: [1, [0, wide], [0, wide]],
  at: [0, up, 0],
});

/** Round corners from a burnished bottom to a hem that a seam sets off below the mouth. */
const SLEEVE = workedEdge(
  "wall",
  [
    [0, 0.35],
    [0.01, 0],
    [0.93, 0],
    [0.935, 0.15],
    [0.945, 0.15],
    [0.95, 0],
    [0.99, 0],
    [1, 0.35],
  ],
  1.5,
);

/** Leather with a panel raised on its outer face. */
const FLAP = piecedForm(
  {
    dress: edgedForm("y", "y", 1, [
      [0, 0.2],
      [0.25, 0],
      [0.75, 0],
      [1, 0.2],
    ]),
    size: [1, 0.8, 1],
    at: [0, -0.1, 0],
  },
  {
    dress: edgedForm("y", "y", 1, [
      [0, 0],
      [0.8, 0],
      [1, 0.2],
    ]),
    size: [0.8, 1, 0.9],
  },
);

/**
 * What high detail shows of the carriers that are worn for a weapon or its ammunition. The
 * seams, hems, studs and bands are design choices in shares of the leather.
 */
export const CARRIER_DRESS: readonly IDetailForm.Row[] = [
  [/^(loop|hanger|strap|strapFoot)$/, strapForm("x", "y", stud(0.3, 1.2), stud(-0.3, 1.2))],
  [/^strapTab$/, strapForm("x", "y")],
  [/^strapTop$/, strapForm("y", "x")],
  // The snap closes low, where the strap laps the pouch.
  [/^strapFront$/, strapForm("x", "y", stud(-0.25, 4))],
  [/^(pouch|box)$/, SLEEVE],
  [/^(beltLoop|strapLoop)/, workedEdge("wall", [[0, 0.3], [0.04, 0], [0.96, 0], [1, 0.3]], 1.2)],
  // A chape stands a little proud of the body that it closes.
  [/^body$/, workedEdge("wall", [
    [0, 0.5], [0.01, 0.15], [0.03, 0], [0.12, 0], [0.125, 0.15], [1, 0.15],
  ], 1.5)],
  // A throat with a bead at either end.
  [/^throat$/, workedEdge("wall", [
    [0, 0.3], [0.05, 0], [0.13, 0], [0.18, 0.15], [0.82, 0.15], [0.87, 0], [0.95, 0], [1, 0.3],
  ], 1.2)],
  [/^lid$/, FLAP],
  // A quiver's foot, belt and mouth are bound.
  [/^tube$/, ringForm([
    [0.6, 0], [1, 0, 0.4], [1, 0.05], [0.7, 0.055], [0.7, 0.47], [1, 0.475], [1, 0.525], [0.7, 0.53],
    [0.7, 0.945], [1, 0.95], [1, 1, -0.4], [0.6, 1], [0, 1], [0, 0],
  ])],
  [/^ring$/, ringForm([
    [0.7, 0], [1, 0, 0.3], [1, 0.12], [0.85, 0.14], [0.85, 0.17], [1, 0.19],
    [1, 0.81], [0.85, 0.83], [0.85, 0.86], [1, 0.88], [1, 1, -0.3], [0.7, 1], [0.3, 1], [0, 1, -0.3],
    [0, 0, 0.3], [0.3, 0],
  ])],
  [/^wall(Front|Back)$/, strapForm("z", "y")],
  [/^wall(Left|Right)$/, strapForm("x", "y")],
];
