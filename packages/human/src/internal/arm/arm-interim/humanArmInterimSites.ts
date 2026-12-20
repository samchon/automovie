import {
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanArmInterim,
  IAutoMovieHumanArmWalk,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_PALM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_PALM";
import { HUMAN_REFERENCE_OUTLINES_FOREARM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOREARM";
import { HUMAN_REFERENCE_OUTLINES_UPPER_ARM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_UPPER_ARM";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "../arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_DELTOID_SPAN_ROOT } from "../deltoid-span/HUMAN_DELTOID_SPAN_ROOT";
import { HUMAN_DELTOID_SPAN_ROOT_GIRTH } from "../deltoid-span/HUMAN_DELTOID_SPAN_ROOT_GIRTH";
import { HUMAN_ARM_INTERIM_BELLY } from "./HUMAN_ARM_INTERIM_BELLY";
import { HUMAN_ARM_INTERIM_KNUCKLE_DORSAL } from "./HUMAN_ARM_INTERIM_KNUCKLE_DORSAL";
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
 * @param ulnarShare Station of MCP5 along the wrist-to-MCP3 axis as a
 *   fraction of that run, when the hand skeleton is available.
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
  ulnarShare?: number,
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
  // The knuckles' depth splits about knuckle III as SOMA-X's template, whose
  // joints place the hand, splits it: its back is the lateral side.
  const [plus, minus]: [number, number] = side === "left"
    ? [HUMAN_ARM_INTERIM_KNUCKLE_DORSAL, 1 - HUMAN_ARM_INTERIM_KNUCKLE_DORSAL]
    : [1 - HUMAN_ARM_INTERIM_KNUCKLE_DORSAL, HUMAN_ARM_INTERIM_KNUCKLE_DORSAL];
  const palm: [number, number, number, number] = [
    hand.breadth / 2 + radialCenter,
    plus * depth,
    -hand.breadth / 2 + radialCenter,
    -minus * depth,
  ];
  const carpus: [number, number, number, number] =
    box(HUMAN_REFERENCE_OUTLINES_FOREARM, 0, inputs.wrist);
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
      share: HUMAN_ARM_INTERIM_BELLY * (1 - HUMAN_ARM_BONES_STYLION_WRIST / forearm),
      edges: box(
        HUMAN_REFERENCE_OUTLINES_FOREARM,
        1 - HUMAN_ARM_INTERIM_BELLY,
        inputs.forearm,
      ),
      fullness: { type: "girth", girth: inputs.forearm },
    },
    {
      site: "wrist",
      bone: 2,
      share: 1 - HUMAN_ARM_BONES_STYLION_WRIST / forearm,
      edges: carpus,
      fullness: { type: "girth", girth: inputs.wrist },
    },
    // The palm between them with the thenar flesh round the thumb's CMC, as
    // SOMA-X's template: each section per its girth, the girth per the
    // wrist's.
    ...HUMAN_REFERENCE_OUTLINES_PALM.rows.map(
      (row: IAutoMovieHumanReferenceOutlineTypes.IRow): IAutoMovieHumanArmWalk.ISiteLaw => {
        const girth: number =
          humanReferenceOutlinesAt(HUMAN_REFERENCE_OUTLINES_PALM, "girth", row.share) * inputs.wrist;
        const edges: [number, number, number, number] =
          box(HUMAN_REFERENCE_OUTLINES_PALM, row.share, girth);
        // The little knuckle reaches the ulnar edge of the knuckle row
        // before MCP3. A wrist-scaled outline alone can miss that joint.
        // Interpolate the two signed supports (mm) with zero slope and
        // curvature at each end, keeping any wider hypothenar contour.
        if (ulnarShare !== undefined) {
          const t: number = AutoMovieGeometryUnitStepOperations.smootherstep(
            Math.min(1, row.share / ulnarShare),
          );
          const ulnar: number = carpus[2] * (1 - t) + palm[2] * t;
          if (ulnar < edges[2]) {
            // This intermediate girth is a reference proportion. Read
            // its conic fullness before extending the ulnar side, so
            // the radial wall that carries the thumb keeps its shape.
            const solved: IAutoMovieViewSection.ISolved = AutoMovieGeometryViewSection.solve(
              `palm ${row.share}`,
              { extents: [edges[0], -edges[3], -edges[2], edges[1]] },
              girth,
            );
            if (solved.section === null || solved.diagnostics.length > 0)
              throw new Error(`The palm outline at ${row.share} cannot fit its reference girth`);
            edges[2] = ulnar;
            return {
              site: `palm ${row.share}`,
              bone: 3,
              share: row.share,
              edges,
              fullness: { type: "shoulder", shoulder: solved.section.shoulders[0] },
            };
          }
        }
        return {
          site: `palm ${row.share}`,
          bone: 3,
          share: row.share,
          edges,
          fullness: { type: "girth", girth },
        };
      },
    ),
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
