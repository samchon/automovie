import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { thinnedRoll } from "../rig-ties/thinnedRoll";
import { sheetOf } from "../yielding-parts/sheetOf";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

/**
 * A bandage roll with its open core along `X`, lying on its own tail, which
 * runs out from under it to `+Z`.
 *
 * The channel `unwound` is the share of the cloth that has been wound off. The roll
 * gets thinner by it, as the cross section of the cloth that is left says, and sinks
 * onto the tail. Cloth that is wound off is a sheet of its own.
 */
export function declareBandageRoll(
  params: AutoMovieArchetypeClinicalMedical.IBandageParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.bandageRoll, ...params.build };
  const colors = { ...CLINICAL_COLORS.bandageRoll, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const width = quantity<Dimension>("width");
  const tailThickness = quantity<Dimension>("tailThickness");
  const radius = scaled(0.5, diameter);
  const coreDiameter = quantity<Dimension>("coreDiameter");
  const core = scaled(0.5, coreDiameter);
  const roll = (outer: Value) =>
    roundPart<Dimension>("roll", outer, width, colors.cloth, core);
  const thinned = thinnedRoll<Dimension>(radius, core);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bandageRoll",
    name: "bandage roll",
    draw,
    stands: true,
    parts: [
      roll(radius),
      {
        ...boxPart<Dimension>(
          "tail",
          width,
          tailThickness,
          quantity<Dimension>("tailLength"),
          colors.cloth,
        ),
        ...sheetOf(params.sheet, "z", ["rollCore"]),
      },
    ],
    connections: [
      placeAt(
        "roll",
        { x: scaled(-0.5, width), y: sum(tailThickness, radius) },
        undefined,
        { z: -90 },
      ),
      placeAt(
        "tail",
        { z: scaled(-1, scaled(build.under, diameter)) },
        { y: "min", z: "min" },
      ),
    ],
    joints: [
      {
        id: "settle",
        kind: "slider",
        at: {
          part: null,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: thinned.most,
        carries: ["roll"],
      },
    ],
    formings: [
      {
        id: "winding",
        part: "roll",
        by: { of: "settle" },
        rows: [{ at: 0 }, { at: thinned.most, shape: roll(thinned.left).shape }],
      },
    ],
    rig: {
      channels: [
        { id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
      couplings: [
        {
          type: "formula",
          id: "settling",
          leader: { of: "unwound" },
          follower: { of: "settle" },
          value: thinned.value,
        },
      ],
    },
    sites: touching([
      {
        id: "rollCore",
        symmetry: "round",
        at: {
          part: "roll",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: coreDiameter,
        length: width,
      },
      {
        id: "tailEnd",
        symmetry: "none",
        at: {
          part: "tail",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: tailThickness,
        length: width,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
