import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

/**
 * A syringe lying along `+X` on its flange, its bare needle at that end in a hub,
 * the plunger drawing back toward `-X`. The plunger rests pushed home.
 */
export function declareSyringe(
  params: AutoMovieArchetypeClinicalMedical.ISyringeParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.syringe, ...params.build };
  const colors = { ...CLINICAL_COLORS.syringe, ...params.colors };
  const barrelLength = quantity<Dimension>("barrelLength");
  const barrelDiameter = quantity<Dimension>("barrelDiameter");
  const flangeDiameter = quantity<Dimension>("flangeDiameter");
  const needleLength = quantity<Dimension>("needleLength");
  const needleDiameter = quantity<Dimension>("needleDiameter");
  const radius = scaled(0.5, barrelDiameter);
  const bore = scaled(1 - 2 * build.wall, radius);
  const front = scaled(0.5, barrelLength);
  const back = scaled(-0.5, barrelLength);
  const plate = scaled(build.plate, barrelDiameter);
  const axisY = scaled(0.5, flangeDiameter);
  const rodLength = sum(barrelLength, plate);
  const sealX = difference(front, plate);
  const rodX = difference(sealX, rodLength);
  const { shoulder, hub, rod } = build;
  /** A place before the barrel, in its diameters. */
  const ahead = (diameters: number) =>
    sum(front, scaled(diameters, barrelDiameter));
  const lay = (part: string, x: typeof front | typeof sealX) =>
    placeAt<Dimension>(part, { x, y: axisY }, undefined, ALONG);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "syringe",
    name: "syringe",
    draw,
    stands: true,
    // The drawn plunger stays in the barrel.
    relations: [{ type: "inside", things: ["seal"], of: "barrel" }],
    fits: [{ parts: ["rod", "rodRib"], depth: scaled(rod.web, barrelDiameter) }],
    parts: [
      roundPart("barrel", radius, barrelLength, colors.barrel, bore),
      roundPart("flange", axisY, plate, colors.barrel, bore),
      ...build.marks.map((_, index) =>
        roundPart<Dimension>(
          `mark${index}`,
          // Its face lies just off the barrel's, so that the two are not one plane.
          scaled(1 + build.clear, radius),
          scaled(build.line, barrelLength),
          colors.marks,
          radius,
        ),
      ),
      {
        id: "shoulder",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius },
            { y: scaled(shoulder.rim, barrelDiameter), outer: radius },
            {
              y: scaled(shoulder.length, barrelDiameter),
              outer: scaled(shoulder.width, radius),
            },
          ],
        },
        color: colors.barrel,
      },
      roundPart(
        "hub",
        scaled(hub.width, radius),
        scaled(hub.length, barrelDiameter),
        colors.hub,
      ),
      roundPart("needle", scaled(0.5, needleDiameter), needleLength, colors.needle),
      boxPart(
        "rod",
        rodLength,
        scaled(rod.width, barrelDiameter),
        scaled(rod.web, barrelDiameter),
        colors.plunger,
      ),
      boxPart(
        "rodRib",
        rodLength,
        scaled(rod.web, barrelDiameter),
        scaled(rod.width, barrelDiameter),
        colors.plunger,
      ),
      // Its rim keeps just clear of the bore, so that the two are not one plane.
      roundPart("seal", scaled(1 - build.clear, bore), plate, colors.seal),
      roundPart(
        "thumbRest",
        scaled(build.rest / 2, flangeDiameter),
        plate,
        colors.plunger,
      ),
    ],
    connections: [
      lay("barrel", back),
      lay("flange", difference(back, plate)),
      ...build.marks.map((share, index) =>
        lay(`mark${index}`, scaled(share, barrelLength)),
      ),
      lay("shoulder", front),
      lay("hub", ahead(shoulder.length)),
      lay("needle", ahead(shoulder.length + hub.length)),
      lay("seal", sealX),
      placeAt("rod", { x: rodX, y: axisY }, { x: "min" }),
      placeAt("rodRib", { x: rodX, y: axisY }, { x: "min" }),
      lay("thumbRest", difference(rodX, plate)),
    ],
    joints: [
      {
        id: "plunger",
        kind: "slider",
        at: {
          part: "thumbRest",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("stroke"),
        carries: ["rod", "rodRib", "seal", "thumbRest"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "plungerPad",
        at: {
          part: "thumbRest",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: scaled(build.rest, flangeDiameter),
        depth: scaled(build.rest, flangeDiameter),
      },
      {
        id: "barrelGrip",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: barrelDiameter,
        length: barrelLength,
      },
      {
        id: "flange",
        symmetry: "none",
        at: {
          part: "flange",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: plate,
        length: flangeDiameter,
      },
      {
        id: "needleTip",
        at: {
          part: "needle",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "capSeat",
        at: {
          part: null,
          // The cap goes a tenth of its hub over it.
          offset: { x: ahead(shoulder.length + hub.length / 10), y: axisY },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
