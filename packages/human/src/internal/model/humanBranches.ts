import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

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
    visit("finger", side, `${side}Hand`, [
      [`${side}ThumbMetacarpal`],
      [`${side}ThumbProximal`],
      [`${side}ThumbDistal`],
    ]);
    for (const digit of ["Index", "Middle", "Ring", "Little"] as const)
      visit("finger", side, `${side}Hand`, [
        [`${side}${digit}Proximal`], [`${side}${digit}Intermediate`], [`${side}${digit}Distal`],
      ]);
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
