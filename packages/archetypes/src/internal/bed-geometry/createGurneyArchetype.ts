import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BED_BUILD } from "./BED_BUILD";
import { BED_COLORS } from "./BED_COLORS";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { declareBedSites } from "./declareBedSites";
import { declareCareRails } from "./declareCareRails";
import { declareCareUndercarriage } from "./declareCareUndercarriage";
import { drawBed } from "./drawBed";

/** A stretcher whose litter lifts, with siderails where its build has them. */
export function createGurneyArchetype(
  { detail, ...params }: AutoMovieArchetypeGurney.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGurney.Affordance, Dimension> {
  const build: IBedInputs.IGurneyBuild = {
    ...BED_BUILD.gurney,
    ...params.build,
  };
  const colors = { ...BED_COLORS.gurney, ...params.colors };
  const width = quantity<"width">("width");
  const length = quantity<"length">("length");
  const under = declareCareUndercarriage({
    build,
    colors,
    track: sum(
      scaled(0.5, quantity<Dimension>("overallWidth")),
      scaled<never>(-0.5, build.casterWidth),
    ),
    under: build.deck,
    carries: ["base", "mattress"],
  });
  const rails =
    build.siderail === null
      ? undefined
      : declareCareRails({ ...build.siderail, color: colors.frame });
  return dressModel<AutoMovieArchetypeGurney.Affordance, Dimension>(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "bed",
      name: "stretcher",
      draw: drawBed("gurney", params, seed),
      parts: [
        ...under.parts,
        {
          id: "base",
          shape: {
            type: "box",
            width,
            height: build.deck,
            depth: quantity<Dimension>("overallLength"),
          },
          color: colors.frame,
        },
        {
          id: "mattress",
          shape: {
            type: "box",
            width,
            height: quantity<Dimension>("thickness"),
            depth: length,
          },
          color: colors.mattress,
          density: build.mattressDensity,
          ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
        },
        ...(rails?.parts ?? []),
      ],
      fits: under.fits,
      connections: [
        ...under.connections,
        {
          parent: { part: null, offset: { y: quantity<Dimension>("litter") } },
          child: { part: "base", align: { y: "max" } },
        },
        {
          parent: { part: "base", align: { y: "max" } },
          child: { part: "mattress", align: { y: "min" } },
        },
        ...(rails?.connections ?? []),
      ],
      joints: [...under.joints, ...(rails?.joints ?? [])],
      sites: touching([
        ...declareBedSites("mattress", width, length),
        ...(rails?.sites ?? []),
      ]),
      rig: {
        channels: [...under.channels, ...(rails?.channels ?? [])],
        couplings: [...under.couplings, ...(rails?.couplings ?? [])],
        symmetries: sidesAlike([
          ["leftSide", "rightSide"],
          ...(rails?.pairs ?? []),
        ]),
      },
      physics: {
        mass: quantity<Dimension>("mass"),
        material: "composite",
        acoustic: "soft",
      },
    },
    detail,
    BED_DRESS.care,
  );
}

type Dimension = IBedInputs.Dimension;
