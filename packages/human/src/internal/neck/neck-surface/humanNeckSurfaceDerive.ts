import {
  AutoMovieEngineLoftChain,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanNeckSurface,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanNeckSurfaceSamplingSection } from "../neck-surface-sampling/humanNeckSurfaceSamplingSection";
import type { IHumanNeckSurfacePath } from "./IHumanNeckSurfacePath";
import { humanNeckSurfacePath } from "./humanNeckSurfacePath";

/**
 * Copy four neck paths, two head paths and the prepared source crown.
 *
 * Principal intervals only bracket the continuous centre-height root; their
 * spacing never selects the resulting station. Bisection resolves a bracket
 * to 1e-6 calibration mm in height or station. The neck centre path must
 * cross each neck target once within head/head.lower and each head target
 * once in the head chains, without an interior reversal that hides further
 * crossings inside one principal interval. Endpoint brackets do not prove
 * that premise for arbitrary source curves. Missing or multiple detected
 * crossings are refused rather than clamped or replaced by a skeletal radius.
 * Tangential contacts without a crossing are outside this display
 * convention.
 *
 * The actual lower ring supplies its mean world height. Public neck length
 * defines only the display band's requested height; it neither resizes the
 * source exterior nor identifies a menton. Half and three-quarter heights
 * retain the collar taper and upper tube within this four-layer display LOD.
 * These fractions are display sampling positions, not anatomical landmarks.
 * The head keeps its existing one-third/two-thirds heights between the copied
 * neck top and actual head.upper crown pole; the final height is that pole,
 * not a finite ring. Per-path material phases and projected-polygon zipper
 * coordinates are separate because source chain charts need not coincide.
 *
 * Path lookup scans L principal intervals and performs at most 64
 * evaluations per crossing; only six eight-point rings and their metadata
 * survive. Dense measurement rings are temporary. No parameter, body or cache
 * is retained. A missing or non-positive public length is unsupported here.
 *
 * @param body The same final body used to derive the skeleton.
 * @param scale Calibration millimetres to physical metres, including stature.
 * @param publicTargetCircumferenceMm Public physical mm, separate from source
 *   C.
 * @param publicLengthMm Public physical mm defining the display band height.
 * @evidence contracts/common.md#principled-implementation The actual shoulder-top mean height and public neck length define an explicit display band; continuous Loft.axis crossings select actual source paths, with the stated crossing limitations.
 * @evidence contracts/common.md#clear-and-simple-design The function coordinates existing loft evaluation and returns six small sections and a terminal point without another calibration, anatomical landmark detector or rig path.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No fixture address, circumference adjustment, head-bevel clamp or skeletal-radius fallback supplies geometry; requested-length display sampling is explicitly distinguished from anatomical recovery.
 * @evidence contracts/common.md#meaningful-documentation The comment states the display convention, numerical tolerance, crossing premise, units, costs and unsupported cases.
 * @evidence contracts/performance.md#efficient-algorithms Five linear interval scans and at most 64 bisections per detected crossing avoid a dense address grid; six 256-phase ring measurements supply source metrics and eight-point projections supply display coordinates.
 * @evidence contracts/performance.md#reuse-equivalent-work The body and scale are supplied by one fixed-body preparation; BodyLaw is not called and pose updates reuse the returned descriptor through the caller.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Dense rings remain local; the returned six eight-point sections and one pole contain no body references or handles.
 */
export function humanNeckSurfaceDerive(
  body: IAutoMovieHumanBodyCalibration,
  scale: number,
  publicTargetCircumferenceMm: number | null,
  publicLengthMm: number | null,
): IAutoMovieHumanNeckSurface.IOutput {
  if (scale <= 0)
    throw new Error("Neck exterior requires a positive physical scale");

  const upper: IAutoMovieLoftChain | undefined = body.chains.find(
    (chain: IAutoMovieLoftChain): boolean => chain.name === "upper",
  );
  if (upper === undefined)
    throw new Error("Neck exterior requires the shoulder envelope");

  if (
    publicLengthMm === null ||
    publicLengthMm <= 0
  )
    throw new Error(
      "Neck exterior display requires a positive neck-length input",
    );

  const phases: number[] = Array.from(
    { length: 8 },
    (_: unknown, i: number): number => (2 * Math.PI * i) / 8,
  );
  const lowerStation: number = upper.layers[upper.layers.length - 1]!.y;
  const lowerHeight: number = AutoMovieEngineLoftChain.axis(
    upper,
    lowerStation,
  )[1];
  const lower: IAutoMovieHumanNeckSurface.ISection =
    humanNeckSurfaceSamplingSection(
      upper,
      lowerStation,
      lowerHeight,
      phases,
      scale,
    );

  const chains: IAutoMovieLoftChain[] = body.chains.filter(
    (chain: IAutoMovieLoftChain): boolean =>
      chain.name === "head" || chain.name === "head.lower",
  );
  const length: number = publicLengthMm / 1000 / scale;
  const middleHeight: number = lowerHeight + length / 2;
  const upperTubeHeight: number = lowerHeight + (3 * length) / 4;
  const topHeight: number = lowerHeight + length;
  const middle: IHumanNeckSurfacePath = humanNeckSurfacePath(
    chains,
    middleHeight,
  );
  const upperTube: IHumanNeckSurfacePath = humanNeckSurfacePath(
    chains,
    upperTubeHeight,
  );
  const top: IHumanNeckSurfacePath = humanNeckSurfacePath(chains, topHeight);
  const sections: IAutoMovieHumanNeckSurface.ISection[] = [
    lower,
    humanNeckSurfaceSamplingSection(
      middle.chain,
      middle.station,
      middleHeight,
      phases,
      scale,
    ),
    humanNeckSurfaceSamplingSection(
      upperTube.chain,
      upperTube.station,
      upperTubeHeight,
      phases,
      scale,
    ),
    humanNeckSurfaceSamplingSection(
      top.chain,
      top.station,
      topHeight,
      phases,
      scale,
    ),
  ];

  // The canonical body pole already supplies the skeleton's head tip. This
  // display does not resolve generated chain.pole overrides. Its existing
  // three display heights end at this point, not at a new circle.
  const crown: IAutoMovieHumanSurfacePole | undefined = body.poles.find(
    (pole: IAutoMovieHumanSurfacePole): boolean =>
      pole.chain === "head.upper" && pole.end === "top",
  );
  const neckTopHeight: number =
    sections[sections.length - 1]!.centre[1] / scale;
  if (
    crown === undefined ||
    crown.point[1] <= neckTopHeight
  )
    throw new Error(
      "Head exterior display requires its source crown above the neck",
    );

  const headChains: IAutoMovieLoftChain[] = body.chains.filter(
    (chain: IAutoMovieLoftChain): boolean =>
      ["head", "head.lower", "head.middle", "head.upper"].includes(chain.name),
  );
  const headSections: [
    IAutoMovieHumanNeckSurface.ISection,
    IAutoMovieHumanNeckSurface.ISection,
  ] = [1, 2].map((index: number): IAutoMovieHumanNeckSurface.ISection => {
    const height: number =
      neckTopHeight + ((crown.point[1] - neckTopHeight) * index) / 3;
    const at: IHumanNeckSurfacePath = humanNeckSurfacePath(headChains, height);
    return humanNeckSurfaceSamplingSection(
      at.chain,
      at.station,
      height,
      phases,
      scale,
    );
  }) as [
    IAutoMovieHumanNeckSurface.ISection,
    IAutoMovieHumanNeckSurface.ISection,
  ];

  return {
    units: "metres",
    bandDefinition: "requested-length",
    phases,
    sections,
    headSections,
    crown: {
      chain: crown.chain,
      end: crown.end,
      point: AutoMovieEngineSolidVector.scale(crown.point, scale),
      critical: crown.critical,
    },
    visibleLength: sections[sections.length - 1]!.centre[1] - lower.centre[1],
    publicTargetLength: publicLengthMm / 1000,
    requestedMidHeight: middleHeight * scale,
    actualMidHeight: sections[1]!.centre[1],
    ...(publicTargetCircumferenceMm === null ||
    publicTargetCircumferenceMm === undefined
      ? {}
      : { publicTargetCircumference: publicTargetCircumferenceMm / 1000 }),
  };
}
