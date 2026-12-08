import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanArmInterim,
  IAutoMovieHumanArmWalk,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_FOREARM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOREARM";
import { HUMAN_REFERENCE_OUTLINES_UPPER_ARM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_UPPER_ARM";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "../arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_DELTOID_SPAN_ROOT } from "../deltoid-span/HUMAN_DELTOID_SPAN_ROOT";
import { HUMAN_DELTOID_SPAN_ROOT_GIRTH } from "../deltoid-span/HUMAN_DELTOID_SPAN_ROOT_GIRTH";
import { humanArmInterimEllipseDepth } from "./humanArmInterimEllipseDepth";

/**
 * The arm's site laws.
 *
 * @param side The arm.
 * @param inputs The arm's tapes and the hands' dimensions, calibration mm.
 * @param elbow The elbow centre.
 * @param wrist The wrist centre.
 * @param placement Actual GH projection and rigid humerus from the same
 *   production skeleton, calibration mm.
 * @param crease Include the independent public palm-crease path.
 * @param radialCenter The palm breadth-centre offset from MCP3 along radial
 *   u, mm; zero for a caller without the source hand record.
 * @returns The site laws.
 */
export function humanArmInterimSites(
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
  if (biceps <= HUMAN_DELTOID_SPAN_ROOT || biceps >= 1)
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
      return humanReferenceOutlinesAt(table, column, share) * girth;
    }
    const lateral: number = read("lateral");
    const medial: number = read("medial");
    const [plus, minus]: [number, number] =
      side === "left" ? [lateral, medial] : [medial, lateral];
    return [read("anterior"), plus, -read("posterior"), -minus];
  }
  const hand: IAutoMovieHumanHandMeasures =
    side === "left" ? inputs.left : inputs.right;
  const depth: number = humanArmInterimEllipseDepth(
    hand.breadth,
    inputs.circumference,
  );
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
      share: HUMAN_DELTOID_SPAN_ROOT,
      edges: box(
        HUMAN_REFERENCE_OUTLINES_UPPER_ARM,
        0.5,
        HUMAN_DELTOID_SPAN_ROOT_GIRTH * inputs.bicep,
      ),
      fullness: {
        type: "girth",
        girth: HUMAN_DELTOID_SPAN_ROOT_GIRTH * inputs.bicep,
      },
    },
    {
      site: "biceps",
      bone: 1,
      share: biceps,
      edges: box(
        HUMAN_REFERENCE_OUTLINES_UPPER_ARM,
        0.5,
        inputs.bicep,
      ),
      fullness: { type: "girth", girth: inputs.bicep },
    },
    {
      site: "elbow",
      bone: 2,
      share: 0,
      edges: box(HUMAN_REFERENCE_OUTLINES_FOREARM, 1, inputs.elbow),
      fullness: { type: "girth", girth: inputs.elbow },
    },
    {
      site: "forearm",
      bone: 2,
      share: 0.215 * (1 - HUMAN_ARM_BONES_STYLION_WRIST / forearm),
      edges: box(
        HUMAN_REFERENCE_OUTLINES_FOREARM,
        1 - 0.215,
        inputs.forearm,
      ),
      fullness: { type: "girth", girth: inputs.forearm },
    },
    {
      site: "wrist",
      bone: 2,
      share: 1 - HUMAN_ARM_BONES_STYLION_WRIST / forearm,
      edges: box(HUMAN_REFERENCE_OUTLINES_FOREARM, 0, inputs.wrist),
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
