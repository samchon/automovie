import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanNeckSurface, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanNeckSurfaceSampling } from "../../../generation/AutoMovieHumanNeckSurfaceSampling";

export function derive(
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
    AutoMovieHumanNeckSurfaceSampling.section(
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
  const middle: IPath = path(chains, middleHeight);
  const upperTube: IPath = path(chains, upperTubeHeight);
  const top: IPath = path(chains, topHeight);
  const sections: IAutoMovieHumanNeckSurface.ISection[] = [
    lower,
    AutoMovieHumanNeckSurfaceSampling.section(
      middle.chain,
      middle.station,
      middleHeight,
      phases,
      scale,
    ),
    AutoMovieHumanNeckSurfaceSampling.section(
      upperTube.chain,
      upperTube.station,
      upperTubeHeight,
      phases,
      scale,
    ),
    AutoMovieHumanNeckSurfaceSampling.section(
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
    !crown.point.every((value: number): boolean => Math.abs(value) !== Infinity) ||
    crown.point[1] <= neckTopHeight
  )
    throw new Error(
      "Head exterior display requires its source crown above the neck",
    );

  const headChains: IAutoMovieLoftChain[] = body.chains.filter(
    (chain: IAutoMovieLoftChain): boolean =>
      ["head", "head.lower", "head.middle", "head.upper"].includes(
        chain.name,
      ),
  );
  const headSections: [
    IAutoMovieHumanNeckSurface.ISection,
    IAutoMovieHumanNeckSurface.ISection,
  ] = [1, 2].map((index: number): IAutoMovieHumanNeckSurface.ISection => {
    const height: number =
      neckTopHeight + ((crown.point[1] - neckTopHeight) * index) / 3;
    const at: IPath = path(headChains, height);
    return AutoMovieHumanNeckSurfaceSampling.section(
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
      point: AutoMovieHumanNeckSurfaceSampling.scaled(crown.point, scale),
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

/*
 * One continuous source address found by centre-height crossing.
 */
interface IPath {
  /*
   * Actual chain owning the address.
   */
  chain: IAutoMovieLoftChain;

  /*
   * Source material station in calibration mm.
   */
  station: number;
}

/*
 * Resolve a bracketed crossing of an actual centre path and a world height.
 * Adjacent principal intervals may report the same endpoint; that one address
 * is retained once. Distinct chain addresses remain distinct and are refused as
 * ambiguous, even when their heights happen to agree.
 */
function path(
  chains: readonly IAutoMovieLoftChain[],
  height: number,
): IPath {
  const roots: IPath[] = [];
  function add(chain: IAutoMovieLoftChain, station: number): void {
    if (
      !roots.some(
        (root: IPath): boolean =>
          root.chain === chain && Math.abs(root.station - station) <= 1e-6,
      )
    )
      roots.push({ chain, station });
  }

  for (const chain of chains)
    for (let i: number = 1; i < chain.layers.length; ++i) {
      let lo: number = chain.layers[i - 1]!.y;
      let hi: number = chain.layers[i]!.y;
      let a: number = AutoMovieEngineLoftChain.axis(chain, lo)[1] - height;
      const b: number = AutoMovieEngineLoftChain.axis(chain, hi)[1] - height;
      if (Math.abs(a) <= 1e-6) add(chain, lo);
      if (Math.abs(b) <= 1e-6) add(chain, hi);
      if (Math.abs(a) <= 1e-6 || Math.abs(b) <= 1e-6 || a * b >= 0) continue;

      // A source interval brackets the target; no world-Y/station identity is used.
      for (let iteration: number = 0; iteration < 64; ++iteration) {
        const mid: number = (lo + hi) / 2;
        const value: number = AutoMovieEngineLoftChain.axis(chain, mid)[1] - height;
        if (Math.abs(value) <= 1e-6 || hi - lo <= 1e-6) {
          hi = mid;
          lo = mid;
          break;
        }
        if (a * value < 0) hi = mid;
        else {
          lo = mid;
          a = value;
        }
      }
      add(chain, (lo + hi) / 2);
    }

  if (roots.length !== 1)
    throw new Error(
      `Exterior display height ${height} has ${roots.length} source crossings`,
    );
  return roots[0]!;
}
