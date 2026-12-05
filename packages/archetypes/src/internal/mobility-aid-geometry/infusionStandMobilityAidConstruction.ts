import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";
import { MobilityAidRecipe } from "./MobilityAidRecipe";

import type { MobilityAidConstructionInfusionStandContact } from "./MobilityAidConstructionInfusionStandContact";
import { drawMobilityAidConstruction } from "./drawMobilityAidConstruction";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";
import { tipMobilityAidConstruction } from "./tipMobilityAidConstruction";

/**
 * Build a wheeled stand with a shaft grip, floor tip and bag hook.
 */
export function infusionStandMobilityAidConstruction(
  params: Omit<AutoMovieArchetypeMobilityAid.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<
  MobilityAidConstructionInfusionStandContact,
  AutoMovieArchetypeMobilityAid.Dimension
> {
  const { builder, d }: ReturnType<typeof drawMobilityAidConstruction<MobilityAidConstructionInfusionStandContact>> =
    drawMobilityAidConstruction<MobilityAidConstructionInfusionStandContact>("infusionStand", params, seed);
  const height: number = d.height!;
  const r: number = d.diameter! / 2;
  const reach: number = d.width! / 2 - MobilityAidRecipe.STAND.castor / 2;
  const leg: number = MobilityAidRecipe.STAND.leg / 2;
  const hub: number = MobilityAidRecipe.STAND.castor + leg;
  const outer: number = hub + MobilityAidRecipe.STAND.outer;
  const legVolume: number = Math.PI * leg ** 2 * reach;
  const castorVolume: number =
    (4 / 3) * Math.PI * (MobilityAidRecipe.STAND.castor / 2) ** 3;
  const outerVolume: number =
    Math.PI * r ** 2 * MobilityAidRecipe.STAND.outer;
  const innerVolume: number =
    Math.PI * (MobilityAidRecipe.STAND.inner / 2) ** 2 * (height - outer);
  const base: number = MobilityAidRecipe.STAND.base / d.mass!;
  const perBase: number =
    base / (MobilityAidRecipe.STAND.legs * (legVolume + castorVolume));
  const perTube: number = (1 - base) / (outerVolume + innerVolume);
  for (let k: number = 0; k < MobilityAidRecipe.STAND.legs; ++k) {
    const angle: number = (2 * Math.PI * k) / MobilityAidRecipe.STAND.legs;
    const out: ReturnType<typeof AutoMovieEngineVector3.create> =
      AutoMovieEngineVector3.create(Math.sin(angle), 0, Math.cos(angle));
    builder.rod(
      `leg${k}`,
      leg,
      AutoMovieEngineVector3.create(0, hub, 0),
      AutoMovieEngineVector3.create(out.x * reach, hub, out.z * reach),
      { color: mobilityAidConstructionMetal, share: perBase * legVolume },
    );
    builder.ball(
      `castor${k}`,
      MobilityAidRecipe.STAND.castor / 2,
      AutoMovieEngineVector3.create(
        out.x * reach,
        MobilityAidRecipe.STAND.castor / 2,
        out.z * reach,
      ),
      { color: "#2c2f33", share: perBase * castorVolume },
    );
  }
  builder.rod(
    "outerTube",
    r,
    AutoMovieEngineVector3.create(0, hub, 0),
    AutoMovieEngineVector3.create(0, outer, 0),
    {
      color: mobilityAidConstructionMetal,
      share: perTube * outerVolume,
    },
  );
  builder.rod(
    "innerTube",
    MobilityAidRecipe.STAND.inner / 2,
    AutoMovieEngineVector3.create(0, outer, 0),
    AutoMovieEngineVector3.create(0, height, 0),
    {
      color: mobilityAidConstructionMetal,
      share: perTube * innerVolume,
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (hub + outer) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * r,
    length: MobilityAidRecipe.STAND.outer,
  });
  builder.affordance({
    id: "hook",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
  });

  tipMobilityAidConstruction(builder);
  return builder.build(d.mass!);
}
