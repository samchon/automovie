import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const CLEAR = "#dfe8ee";
const WHITE = "#c9ccd0";

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

/** Graduations by their share of the barrel's length from its middle. */
const MARKS = [-0.2, -0.05, 0.1, 0.25, 0.4] as const;

/**
 * A syringe lying along `+X` on its flange, its needle at that end in a hub
 * under a pull-off cap, the plunger drawing back toward `-X`. The plunger rests
 * pushed home.
 */
export function declareSyringe(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const barrelLength = quantity<Dimension>("barrelLength");
  const barrelDiameter = quantity<Dimension>("barrelDiameter");
  const flangeDiameter = quantity<Dimension>("flangeDiameter");
  const needleLength = quantity<Dimension>("needleLength");
  const needleDiameter = quantity<Dimension>("needleDiameter");
  const capLength = quantity<Dimension>("capLength");
  const radius = scaled(0.5, barrelDiameter);
  const bore = scaled(0.85, radius);
  const front = scaled(0.5, barrelLength);
  const back = scaled(-0.5, barrelLength);
  const plate = scaled(0.15, barrelDiameter);
  const axisY = scaled(0.5, flangeDiameter);
  const rodLength = sum(barrelLength, plate);
  const sealX = difference(front, plate);
  const rodX = difference(sealX, rodLength);
  const ahead = (radii: number) => sum(front, scaled(radii, radius));
  const capX = ahead(0.4);
  const capEnd = scaled(0.1, radius);
  const lay = (part: string, x: typeof front | typeof sealX) =>
    placeAt<Dimension>(part, { x, y: axisY }, undefined, ALONG);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "syringe",
    name: "syringe",
    draw,
    stands: true,
    parts: [
      roundPart("barrel", radius, barrelLength, CLEAR, bore),
      roundPart("flange", axisY, plate, CLEAR, bore),
      ...MARKS.map((_, index) =>
        roundPart<Dimension>(
          `mark${index}`,
          scaled(1.01, radius),
          scaled(0.008, barrelLength),
          "#17171a",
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
        color: CLEAR,
      },
      roundPart("hub", scaled(0.3, radius), radius, "#2f6fb0"),
      roundPart("needle", scaled(0.5, needleDiameter), needleLength, "#b9bcc2"),
      roundPart(
        "needleCap",
        scaled(0.45, radius),
        difference(capLength, capEnd),
        "#e27a2c",
        scaled(0.34, radius),
      ),
      roundPart("needleCapEnd", scaled(0.45, radius), capEnd, "#e27a2c"),
      boxPart(
        "rod",
        rodLength,
        scaled(1.5, radius),
        scaled(0.18, radius),
        WHITE,
      ),
      boxPart(
        "rodRib",
        rodLength,
        scaled(0.18, radius),
        scaled(1.5, radius),
        WHITE,
      ),
      roundPart("seal", scaled(0.84, radius), plate, "#2b2b2e"),
      roundPart("thumbRest", scaled(0.45, flangeDiameter), plate, WHITE),
    ],
    connections: [
      lay("barrel", back),
      lay("flange", difference(back, plate)),
      ...MARKS.map((share, index) =>
        lay(`mark${index}`, scaled(share, barrelLength)),
      ),
      lay("shoulder", front),
      lay("hub", ahead(0.3)),
      lay("needle", ahead(1.3)),
      lay("needleCap", capX),
      lay("needleCapEnd", sum(capX, difference(capLength, capEnd))),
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
      {
        id: "cap",
        kind: "slider",
        at: {
          part: "needleCap",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: capLength,
        carries: ["needleCap", "needleCapEnd"],
        rides: null,
      },
    ],
    sites: [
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
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "needleCap",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "cap",
        grip: "precision",
        aperture: scaled(0.9, radius),
        length: capLength,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
