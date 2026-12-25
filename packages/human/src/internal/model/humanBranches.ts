import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import { HUMAN_FINGERS } from "./HUMAN_FINGERS";

/**
 * Parent-first paths of the anatomical rig. A shared station keeps distinct
 * controls without a coincident tangent segment. The last control of a path
 * points at its next branch or an independently measured end.
 */
export function humanBranches(
  visit: (
    region: IAutoMovieHumanSharedSkeleton.ILine["region"],
    side: "left" | "right" | null,
    parent: AutoMovieHumanJointName | null,
    stations: readonly (readonly AutoMovieHumanJointName[])[],
    end?: AutoMovieHumanJointName,
  ) => void,
): void {
  visit("trunk", null, null, [["hips"], ["spine"], ["chest"]], "neck");
  visit("neck", null, "chest", [["neck"], ["atlas"]], "head");
  visit("cranium", null, "atlas", [["head"]]);
  visit("cranium", null, "head", [["jaw"]]);
  for (const side of ["left", "right"] as const) {
    visit("cranium", side, "head", [[`${side}Eye`]]);
    visit(
      "arm",
      side,
      "chest",
      [
        [`${side}Shoulder`],
        [`${side}Scapula`, `${side}UpperArm`],
        [`${side}LowerArm`],
        [`${side}Hand`],
      ],
      `${side}MiddleProximal`,
    );
    for (const { name, phalanges } of HUMAN_FINGERS)
      visit("finger", side, `${side}Hand`, phalanges.map(
        (phalanx) => [`${side}${name}${phalanx}` as AutoMovieHumanJointName],
      ));
    visit(
      "leg",
      side,
      "hips",
      [[`${side}UpperLeg`], [`${side}LowerLeg`]],
      `${side}Foot`,
    );
    visit("foot", side, `${side}LowerLeg`, [
      [`${side}Foot`, `${side}Subtalar`],
      [`${side}Midfoot`],
    ]);
    visit("toe", side, `${side}Midfoot`, [
      [`${side}HalluxProximal`],
      [`${side}HalluxDistal`],
    ]);
    for (const digit of [2, 3, 4, 5] as const)
      visit("toe", side, `${side}Midfoot`, [
        [`${side}Toe${digit}Proximal`], [`${side}Toe${digit}Intermediate`], [`${side}Toe${digit}Distal`],
      ]);
  }
}
