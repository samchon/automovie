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
import { HUB_SEAT_SHARE } from "./HUB_SEAT_SHARE";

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
  const bore = difference(radius, scaled(build.wall, barrelDiameter));
  const front = scaled(0.5, barrelLength);
  const back = scaled(-0.5, barrelLength);
  const plate = scaled(build.plate, barrelDiameter);
  const axisY = scaled(0.5, flangeDiameter);
  const rodLength = sum(barrelLength, plate);
  const sealX = difference(front, plate);
  const rodX = difference(sealX, rodLength);
  const { shoulder, hub, rod } = build;
  const shoulderEnd = sum(front, scaled(shoulder.length, barrelDiameter));
  const hubLength = scaled(hub.length, barrelDiameter);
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
          sum(radius, scaled(build.clear, radius)),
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
        hubLength,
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
      roundPart("seal", difference(bore, scaled(build.clear, bore)), plate, colors.seal),
      roundPart(
        "thumbRest",
        scaled(build.rest, axisY),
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
      lay("hub", shoulderEnd),
      lay("needle", sum(shoulderEnd, hubLength)),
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
        radius: scaled(build.rest, axisY),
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
        surface: { type: "point" },
        at: {
          part: "needle",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "capSeat",
        surface: { type: "point" },
        at: {
          part: null,
          offset: { x: sum(shoulderEnd, scaled(HUB_SEAT_SHARE, hubLength)), y: axisY },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
