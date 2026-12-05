import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeScenicParadeBanner } from "../../props/AutoMovieArchetypeScenicParadeBanner";

import type { ScenicParadeBannerAffordance } from "./ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/** A wide parade banner carried as one rigid prop by two performers. */
export function createScenicParadeBannerArchetype(
  params: AutoMovieArchetypeScenicParadeBanner.IParams = {},
  seed?: number,
): AutoMovieArchetype<ScenicParadeBannerAffordance, ScenicParadeBannerDimension> {
  const draw: AutoMovieArchetypeDrawSession<ScenicParadeBannerDimension> =
    new AutoMovieArchetypeDrawSession(
      "scenicParadeBanner",
      UNITS,
      seed,
      params,
    );
  const {
    width,
    panelHeight,
    depth,
    poleHeight,
    poleDiameter,
    mass,
  }: Record<ScenicParadeBannerDimension, number> = draw.dimensions(BANDS);
  const builder: AutoMovieArchetypeBuilder<ScenicParadeBannerAffordance, ScenicParadeBannerDimension> =
    new AutoMovieArchetypeBuilder({
      material: "wood",
      id: params.id,
      name: "scenic parade banner",
      draw,
    });

  const panelBottom: number = poleHeight - panelHeight;
  const panelCenter: number = poleHeight - panelHeight / 2;
  builder.box(
    "panel",
    AutoMovieEngineVector3.create(width, panelHeight, depth),
    AutoMovieEngineVector3.create(0, panelCenter, 0),
    { color: "#885149" },
  );
  for (const [pole, grip, x] of [
    ["leftPole", "leftGrip", -width / 2],
    ["rightPole", "rightGrip", width / 2],
  ] as const) {
    builder.rod(
      pole,
      poleDiameter / 2,
      AutoMovieEngineVector3.create(x, 0, 0),
      AutoMovieEngineVector3.create(x, poleHeight, 0),
    );
    builder.affordance({
      id: grip,
      kind: "handle",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, panelBottom / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      symmetry: "round",
      aperture: poleDiameter,
      length: panelBottom,
    });
  }

  builder.affordance({
    id: "face",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, panelCenter, depth / 2),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width,
    depth: panelHeight,
  });
  return builder.build(mass);
}

/**
 * The parade contract establishes the shared carry. Dimensions are authored for
 * staging.
 */
const SCENIC: string =
  "Authored set dimensions for one banner shared by two carriers, as described in the Arlington Patriots Day Parade contract (https://www.arlingtonma.gov/home/showpublisheddocument/33593/636227460660770000).";

/**
 * Units paired with the banner's authorable dimensions for draw provenance.
 */
const UNITS: Readonly<Record<ScenicParadeBannerDimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  panelHeight: "m",
  depth: "m",
  poleHeight: "m",
  poleDiameter: "m",
  mass: "kg",
};

/**
 * Independent set dimensions keep the panel above an exposed grip on each pole.
 */
const BANDS: Readonly<Record<ScenicParadeBannerDimension, IAutoMovieArchetypeBand>> = {
  width: AutoMovieArchetypeBand.metres(1.2, 2.2, SCENIC, true),
  panelHeight: AutoMovieArchetypeBand.metres(0.35, 0.7, SCENIC, true),
  depth: AutoMovieArchetypeBand.metres(0.008, 0.02, SCENIC, true),
  poleHeight: AutoMovieArchetypeBand.metres(1.1, 1.6, SCENIC, true),
  poleDiameter: AutoMovieArchetypeBand.metres(0.026, 0.048, SCENIC, true),
  mass: AutoMovieArchetypeBand.of("kg", 0.6, 1.8, SCENIC, true),
};
