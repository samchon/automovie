import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";

/** Shares of the cloth's depth round the core at which the roll is stated, falling. */
const DEPTHS = [1, 0.75, 0.5, 0.25, 0.05] as const;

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
  const diameter = quantity<Dimension>("diameter");
  const width = quantity<Dimension>("width");
  const tailThickness = quantity<Dimension>("tailThickness");
  const radius = scaled(0.5, diameter);
  const core = scaled(0.5, quantity<Dimension>("coreDiameter"));
  const depth = difference<Dimension>(radius, core);
  const roll = (outer: Value) =>
    roundPart<Dimension>("roll", outer, width, build.color, core);
  const rows = DEPTHS.map((share) => {
    const left: Value = sum(core, scaled(share, depth));
    return {
      share,
      left,
      sunk: scaled<Dimension>(1 - share, depth),
      unwound: {
        operator: "/",
        left: difference<Dimension>(square(radius), square(left)),
        right: difference<Dimension>(square(radius), square(core)),
      } as const,
    };
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bandageRoll",
    name: "bandage roll",
    draw,
    stands: true,
    parts: [
      roll(radius),
      boxPart(
        "tail",
        width,
        tailThickness,
        quantity<Dimension>("tailLength"),
        build.color,
      ),
    ],
    connections: [
      placeAt(
        "roll",
        { x: scaled(-0.5, width), y: sum(tailThickness, radius) },
        undefined,
        { z: -90 },
      ),
      placeAt("tail", { z: scaled(-build.under, diameter) }, { y: "min", z: "min" }),
    ],
    joints: [
      {
        id: "settle",
        kind: "slider",
        at: {
          part: null,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: depth,
        carries: ["roll"],
      },
    ],
    formings: [
      {
        id: "winding",
        part: "roll",
        by: { of: "unwound" },
        rows: rows.map(({ share, left, unwound }) => ({
          at: unwound,
          ...(share === 1 ? {} : { shape: roll(left).shape }),
        })),
      },
    ],
    rig: {
      channels: [
        { id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
      couplings: [
        {
          type: "table",
          id: "settling",
          leader: { of: "unwound" },
          follower: { of: "settle" },
          rows: rows.map(({ unwound, sunk }) => ({ leader: unwound, follower: sunk })),
        },
      ],
    },
    sites: touching([
      {
        id: "rollCore",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "roll",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: width,
      },
      {
        id: "tailEnd",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "tail",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tailThickness,
        length: width,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The area of a square of this side. */
const square = (side: Value) =>
  ({ operator: "*", left: side, right: side }) as const;
