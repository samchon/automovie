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
  /** The hub starts within the shoulder, and the needle ends it. */
  const hubEnd = 0.3 + 2 * build.hub.length;
  const ahead = (radii: number) => sum(front, scaled(radii, radius));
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
    parts: [
      roundPart("barrel", radius, barrelLength, build.barrelColor, bore),
      roundPart("flange", axisY, plate, build.barrelColor, bore),
      ...build.marks.map((_, index) =>
        roundPart<Dimension>(
          `mark${index}`,
          scaled(1.01, radius),
          scaled(0.008, barrelLength),
          build.markColor,
          radius,
        ),
      ),
      {
        id: "shoulder",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: radius },
            { y: scaled(0.1, radius), outer: radius },
            { y: scaled(0.3, radius), outer: scaled(0.25, radius) },
          ],
        },
        color: build.barrelColor,
      },
      roundPart(
        "hub",
        scaled(build.hub.width, radius),
        scaled(build.hub.length, barrelDiameter),
        build.hubColor,
      ),
      roundPart("needle", scaled(0.5, needleDiameter), needleLength, build.needleColor),
      boxPart(
        "rod",
        rodLength,
        scaled(1.5, radius),
        scaled(0.18, radius),
        build.plungerColor,
      ),
      boxPart(
        "rodRib",
        rodLength,
        scaled(0.18, radius),
        scaled(1.5, radius),
        build.plungerColor,
      ),
      roundPart("seal", scaled(0.99, bore), plate, build.sealColor),
      roundPart(
        "thumbRest",
        scaled(build.rest / 2, flangeDiameter),
        plate,
        build.plungerColor,
      ),
    ],
    connections: [
      lay("barrel", back),
      lay("flange", difference(back, plate)),
      ...build.marks.map((share, index) =>
        lay(`mark${index}`, scaled(share, barrelLength)),
      ),
      lay("shoulder", front),
      lay("hub", ahead(0.3)),
      lay("needle", ahead(hubEnd)),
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
        kind: "surface",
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
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: barrelDiameter,
        length: barrelLength,
      },
      {
        id: "flange",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "flange",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: plate,
        length: flangeDiameter,
      },
      {
        id: "needleTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "needle",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "capSeat",
        kind: "socket",
        at: {
          part: null,
          offset: { x: ahead(0.4), y: axisY },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
