import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BED_BUILD } from "./BED_BUILD";
import { BED_COLORS } from "./BED_COLORS";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { declareCareRails } from "./declareCareRails";
import { declareCareUndercarriage } from "./declareCareUndercarriage";
import { drawBed } from "./drawBed";

/** A hospital bed whose litter lifts, whose backrest turns and whose rails drop. */
export function createHospitalBedArchetype(
  { detail, ...params }: AutoMovieArchetypeHospitalBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHospitalBed.Affordance,
  Dimension
> {
  const build: IBedInputs.IHospitalBuild = {
    ...BED_BUILD.hospital,
    ...params.build,
  };
  const colors = { ...BED_COLORS.hospital, ...params.colors };
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const litter = quantity<Dimension>("litter");
  const thickness = quantity<Dimension>("thickness");
  const back: Value = scaled(build.backrest, length);
  const seat: Value = difference(length, back);
  const top: Value = sum(litter, thickness);
  const under = declareCareUndercarriage({
    build,
    colors,
    track: scaled(build.casterSpread, width),
    under: sum<never>(build.panel, build.deck),
    carries: ["frame", "base", "mattress"],
  });
  const rails = declareCareRails({
    color: colors.frame,
    rise: quantity<Dimension>("rail"),
    thickness: scaled(
      0.5,
      difference(quantity<Dimension>("overallWidth"), width),
    ),
  });
  return dressModel<AutoMovieArchetypeHospitalBed.Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "hospital bed",
    draw: drawBed("hospital", params, seed),
    parts: [
      ...under.parts,
      {
        id: "frame",
        shape: {
          type: "box",
          width,
          height: build.deck,
          depth: quantity<Dimension>("overallLength"),
        },
        color: colors.frame,
      },
      {
        id: "base",
        shape: { type: "box", width, height: build.panel, depth: seat },
        color: colors.frame,
      },
      {
        id: "backrest",
        shape: { type: "box", width, height: build.panel, depth: back },
        color: colors.frame,
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: seat },
        color: colors.mattress,
        density: build.mattressDensity,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      {
        id: "mattressBack",
        shape: { type: "box", width, height: thickness, depth: back },
        color: colors.mattress,
        density: build.mattressDensity,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...rails.parts,
    ],
    fits: under.fits,
    connections: [
      ...under.connections,
      {
        parent: { part: null, offset: { y: difference(litter, build.panel) } },
        child: { part: "frame", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: litter, z: scaled(0.5, length) } },
        child: { part: "base", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: litter, z: scaled(-0.5, length) } },
        child: { part: "backrest", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      {
        parent: { part: "backrest", align: { y: "max" } },
        child: { part: "mattressBack", align: { y: "min" } },
      },
      ...rails.connections,
    ],
    joints: [
      ...under.joints,
      {
        // About the mattress's upper crease, so that the two sections part below
        // it and never press into each other.
        id: "backrestTurn",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: top, z: difference(back, scaled(0.5, length)) },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        travel: build.backrestTurn,
        carries: ["backrest", "mattressBack"],
        rides: "lift",
      },
      ...rails.joints,
    ],
    sites: touching([
      {
        id: "top",
        at: { part: null, offset: { y: top } },
        width,
        depth: length,
        rides: "lift",
      },
      ...(
        [
          ["leftSide", 1],
          ["rightSide", -1],
        ] as const
      ).map(([id, sign]) => (sitting({
        id,
        at: {
          part: null,
          offset: { x: scaled(scaled<never>(0.5, sign), width), y: top },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: scaled<never>(-1, sign) },
          },
        },
        width: length,
        depth: scaled(0.5, width),
        rides: "lift" as const,
      }))),
      ...rails.sites,
    ]),
    rig: {
      channels: [...under.channels, ...rails.channels],
      couplings: [...under.couplings, ...rails.couplings],
      symmetries: sidesAlike([["leftSide", "rightSide"], ...rails.pairs]),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  }, detail, BED_DRESS.care);
}
type Dimension = IBedInputs.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
