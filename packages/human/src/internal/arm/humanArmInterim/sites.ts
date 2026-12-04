import type { AutoMovieVector3Tuple, IAutoMovieHumanArmConstruction, IAutoMovieHumanArmInterim, IAutoMovieHumanArmWalk, IAutoMovieHumanHandMeasures, IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";
import { AutoMovieHumanArmBones } from "../../../generation/AutoMovieHumanArmBones";
import { AutoMovieHumanDeltoidSpan } from "../../../generation/AutoMovieHumanDeltoidSpan";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

import { ellipseDepth } from "./ellipseDepth";

export function sites(
  side: "left" | "right",
  inputs: IAutoMovieHumanArmConstruction.IInputs,
  elbow: AutoMovieVector3Tuple,
  wrist: AutoMovieVector3Tuple,
  placement: IAutoMovieHumanArmInterim.ISitesPlacement,
  crease: boolean = false,
  radialCenter: number = 0,
): IAutoMovieHumanArmWalk.ISiteLaw[] {
  const biceps: number =
    (inputs.upper / 2 - placement.projection) / placement.humerus;
  if (biceps <= AutoMovieHumanDeltoidSpan.ROOT || biceps >= 1)
    throw new Error(
      "The retained biceps midpoint must follow the first free deltoid source row inside the humerus",
    );
  const forearm: number = Math.hypot(
    wrist[0] - elbow[0],
    wrist[1] - elbow[1],
    wrist[2] - elbow[2],
  );
  function box(
    table: IAutoMovieHumanReferenceOutlineTypes.ITable,
    share: number,
    girth: number,
  ): [number, number, number, number] {
    function read(column: string): number {
      return AutoMovieHumanReferenceOutlines.at(table, column, share) * girth;
    }
    const lateral: number = read("lateral");
    const medial: number = read("medial");
    const [plus, minus]: [number, number] =
      side === "left" ? [lateral, medial] : [medial, lateral];
    return [read("anterior"), plus, -read("posterior"), -minus];
  }
  const hand: IAutoMovieHumanHandMeasures =
    side === "left" ? inputs.left : inputs.right;
  const depth: number = ellipseDepth(hand.breadth, inputs.circumference);
  const palm: [number, number, number, number] = [
    hand.breadth / 2 + radialCenter,
    depth / 2,
    -hand.breadth / 2 + radialCenter,
    -depth / 2,
  ];
  return [
    {
      site: "deltoid",
      bone: 1,
      share: AutoMovieHumanDeltoidSpan.ROOT,
      edges: box(
        AutoMovieHumanReferenceOutlines.UPPER_ARM,
        0.5,
        AutoMovieHumanDeltoidSpan.ROOT_GIRTH * inputs.bicep,
      ),
      fullness: {
        type: "girth",
        girth: AutoMovieHumanDeltoidSpan.ROOT_GIRTH * inputs.bicep,
      },
    },
    {
      site: "biceps",
      bone: 1,
      share: biceps,
      edges: box(
        AutoMovieHumanReferenceOutlines.UPPER_ARM,
        0.5,
        inputs.bicep,
      ),
      fullness: { type: "girth", girth: inputs.bicep },
    },
    {
      site: "elbow",
      bone: 2,
      share: 0,
      edges: box(AutoMovieHumanReferenceOutlines.FOREARM, 1, inputs.elbow),
      fullness: { type: "girth", girth: inputs.elbow },
    },
    {
      site: "forearm",
      bone: 2,
      share: 0.215 * (1 - AutoMovieHumanArmBones.STYLION_WRIST / forearm),
      edges: box(
        AutoMovieHumanReferenceOutlines.FOREARM,
        1 - 0.215,
        inputs.forearm,
      ),
      fullness: { type: "girth", girth: inputs.forearm },
    },
    {
      site: "wrist",
      bone: 2,
      share: 1 - AutoMovieHumanArmBones.STYLION_WRIST / forearm,
      edges: box(AutoMovieHumanReferenceOutlines.FOREARM, 0, inputs.wrist),
      fullness: { type: "girth", girth: inputs.wrist },
    },
    {
      site: "knuckles",
      bone: 3,
      share: 1,
      edges: [...palm],
      fullness: { type: "girth", girth: inputs.circumference },
    },
    ...(crease
      ? [
          {
            site: "crease",
            bone: 4,
            share: 1,
            edges: [...palm],
            fullness: { type: "shoulder", shoulder: Math.SQRT2 - 1 },
          } satisfies IAutoMovieHumanArmWalk.ISiteLaw,
        ]
      : []),
  ];
}
