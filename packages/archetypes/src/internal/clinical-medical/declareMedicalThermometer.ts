import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/**
 * A digital thermometer lying along `+X`, its metal probe at that end beyond a
 * tapered nose. The display lies in a window of the cover and the key goes down
 * through a hole of it.
 */
export function declareMedicalThermometer(
  params: AutoMovieArchetypeClinicalMedical.IThermometerParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.medicalThermometer, ...params.build };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const probeDiameter = quantity<Dimension>("probeDiameter");
  const buttonSize = quantity<Dimension>("buttonSize");
  const travel = quantity<Dimension>("travel");
  const front = scaled(0.5, length);
  const { window } = build;
  const floor = scaled(1 - build.cover, thickness);
  const cover = scaled(build.cover, thickness);
  const axisY = scaled(0.42, thickness);
  const keyX = scaled(build.key, length);
  const windowX = scaled(window.along, length);
  // The screen lies in its window with a little room.
  const screenLength = scaled(0.97 * window.length, length);
  const screenWidth = scaled(0.97 * window.width, width);
  const turnedAlong = { z: -90 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "medicalThermometer",
    name: "medical thermometer",
    draw,
    stands: true,
    parts: [
      bevelledBlock(
        "body",
        { x: length, y: floor, z: width },
        scaled(0.15, thickness),
        build.caseColor,
      ),
      extrudedPart(
        "cover",
        roundedOutline(
          scaled(0.97, length),
          scaled(0.82, width),
          scaled(0.2, width),
        ),
        cover,
        build.coverColor,
        [
          roundedOutline(
            scaled(window.length, length),
            scaled(window.width, width),
            scaled(0.05, width),
            { x: windowX, y: 0 },
          ),
          circleOutline(scaled(0.56, buttonSize), { x: keyX, y: 0 }),
        ],
      ),
      {
        id: "nose",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.38, thickness) },
            {
              y: scaled(build.nose, length),
              outer: scaled(0.65, probeDiameter),
            },
          ],
        },
        color: build.caseColor,
      },
      roundPart(
        "probe",
        scaled(0.5, probeDiameter),
        quantity<Dimension>("probeLength"),
        build.probeColor,
      ),
      boxPart(
        "screen",
        screenLength,
        scaled(0.05, thickness),
        screenWidth,
        build.screenColor,
      ),
      roundPart(
        "key",
        scaled(0.5, buttonSize),
        sum(cover, scaled(0.5, travel)),
        build.keyColor,
      ),
    ],
    connections: [
      placeAt("body", {}, { y: "min" }),
      placeAt("cover", { y: thickness }, { z: "min" }, { x: 90 }),
      placeAt("nose", { x: front, y: axisY }, undefined, turnedAlong),
      placeAt("probe", { x: front, y: axisY }, undefined, turnedAlong),
      placeAt("screen", { x: windowX, y: floor }, { y: "min" }),
      placeAt("key", { x: keyX, y: sum(floor, travel) }),
    ],
    joints: [
      {
        id: "button",
        kind: "button",
        at: { part: "key", align: { y: "max" }, facing: UP },
        travel,
        carries: ["key"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "buttonPad",
        kind: "surface",
        at: { part: "key", align: { y: "max" }, facing: UP },
        width: buttonSize,
        depth: buttonSize,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          offset: { x: scaled(-0.2, length) },
          facing: UP,
        },
        grip: "precision",
        aperture: width,
        length: scaled(0.3, length),
      },
      {
        id: "probeTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "probe",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "display",
        kind: "surface",
        direction: "normal",
        at: { part: "screen", align: { y: "max" }, facing: UP },
        width: screenLength,
        depth: screenWidth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
