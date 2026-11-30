import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCyclingHelmet } from "../AutoMovieArchetypeCyclingHelmet";
import { WornPropDraw } from "./WornPropDraw";

export function createCyclingHelmet(
  params: Pick<
    WornPropDraw.IParams,
    "id" | "width" | "depth" | "height" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCyclingHelmet.Affordance,
  AutoMovieArchetypeCyclingHelmet.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof WornPropDraw.prepare<AutoMovieArchetypeCyclingHelmet.Affordance>
  > = WornPropDraw.prepare<AutoMovieArchetypeCyclingHelmet.Affordance>(
    "helmet",
    params,
    seed,
  );
  const halfWidth: number = d.width / 2;
  const halfDepth: number = d.depth / 2;
  const wall: number = WornPropDraw.SHELL;
  const crown: number = d.height - wall;
  const capScale: number =
    UPPER_SCALE +
    ((TOP_SCALE - UPPER_SCALE) * (crown / d.height - UPPER_RISE)) /
      (1 - UPPER_RISE);
  const sections: readonly IScaleSection[] = [
    { height: 0, scale: 1 },
    { height: LOWER_RISE * d.height, scale: LOWER_SCALE },
    { height: UPPER_RISE * d.height, scale: UPPER_SCALE },
    { height: crown, scale: capScale },
  ];
  const outer: readonly IAutoMovieVector3[][] = sections.map(outerRing);
  const inner: readonly IAutoMovieVector3[][] = sections.map(innerRing);

  // The cap seam lies on the original outer slope. Its lower face makes the
  // actual underside the wear socket touches, above the open rim and walls.
  builder.convex(
    "shell",
    [
      ...outer[outer.length - 1]!,
      ...ring(d.height, TOP_SCALE, halfWidth, halfDepth),
    ],
    undefined,
    { color: COLOR },
  );
  for (let band: number = 0; band < sections.length - 1; ++band) {
    for (let sector: number = 0; sector < SECTORS; ++sector) {
      const next: number = (sector + 1) % SECTORS;
      const corners: readonly IAutoMovieVector3[] = [
        outer[band]![sector]!,
        outer[band]![next]!,
        inner[band]![sector]!,
        inner[band]![next]!,
        outer[band + 1]![sector]!,
        outer[band + 1]![next]!,
        inner[band + 1]![sector]!,
        inner[band + 1]![next]!,
      ];
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        corners.reduce(
          AutoMovieEngineVector3.add,
          AutoMovieEngineVector3.create(0, 0, 0),
        ),
        1 / corners.length,
      );
      builder.convex(
        `shell-wall-${band}-${sector}`,
        corners.map(local),
        centre,
        { color: COLOR },
      );

      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.subtract(point, centre);
      }
    }
  }

  // At the right rim the outer panel runs inward as it rises. Center the
  // grip between the wall faces, with its approach on the panel normal
  // and its wrapped line on the rim tangent.
  const slope: number =
    ((1 - LOWER_SCALE) * halfWidth) / (LOWER_RISE * d.height);
  const rise: number = RIM_INSET / (2 * slope);
  const aperture: number = wall / Math.hypot(1, slope);
  builder.affordance({
    id: "hold",
    kind: "handle",
    // The wall is pinched across its thickness alike with the thumb outside
    // or inside: a half turn about the rim's tangent is the same grasp.
    symmetry: "half",
    frame: AutoMovieArchetypeFrame.facing(
      { x: -halfWidth + slope * rise + wall / 2, y: rise, z: 0 },
      { x: -1, y: slope, z: 0 },
      { x: 0, y: 0, z: 1 },
    ),
    extent: null,
    grip: "power",
    aperture,
  });
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      { x: 0, y: crown, z: 0 },
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ),
    extent: null,
  });
  return builder.build(d.mass);

  function outerRing(section: IScaleSection): IAutoMovieVector3[] {
    return ring(section.height, section.scale, halfWidth, halfDepth);
  }

  // Both rings at a section follow the same rays. Adjacent wall cells then
  // share faces, keeping the cavity open without overlapping solid volumes.
  function innerRing(section: IScaleSection): IAutoMovieVector3[] {
    return ring(
      section.height,
      section.scale - wall / halfWidth,
      halfWidth,
      halfDepth,
    );
  }
}

interface IScaleSection {
  height: number;
  scale: number;
}

const SECTORS: number = 12;
const LOWER_RISE: number = 0.55;
const LOWER_SCALE: number = 0.86;
const UPPER_RISE: number = 0.85;
const UPPER_SCALE: number = 0.55;
const TOP_SCALE: number = 0.12;
const RIM_INSET: number = 0.01;
const COLOR: string = "#d33f2f";

function ring(
  height: number,
  scale: number,
  halfWidth: number,
  halfDepth: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let sector: number = 0; sector < SECTORS; ++sector) {
    const angle: number = (2 * Math.PI * sector) / SECTORS;
    points.push({
      x: Math.cos(angle) * scale * halfWidth,
      y: height,
      z: Math.sin(angle) * scale * halfDepth,
    });
  }
  return points;
}
