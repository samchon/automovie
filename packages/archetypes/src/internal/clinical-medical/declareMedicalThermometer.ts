import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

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
  const colors = { ...CLINICAL_COLORS.medicalThermometer, ...params.colors };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const probeDiameter = quantity<Dimension>("probeDiameter");
  const buttonSize = quantity<Dimension>("buttonSize");
  const travel = quantity<Dimension>("travel");
  const front = scaled(0.5, length);
  const { window, plate, nose, grip, screen } = build;
  const cover = scaled(build.cover, thickness);
  const floor = difference(thickness, cover);
  const axisY = scaled(build.axis, thickness);
  const keyX = scaled(build.key, length);
  const windowX = scaled(window.along, length);
  const screenLength = scaled(screen.fill, scaled(window.length, length));
  const screenWidth = scaled(screen.fill, scaled(window.width, width));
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
        scaled(build.bevel, thickness),
        colors.case,
      ),
      extrudedPart(
        "cover",
        roundedOutline(
          scaled(plate.length, length),
          scaled(plate.width, width),
          scaled(plate.corner, width),
        ),
        cover,
        colors.cover,
        [
          roundedOutline(
            scaled(window.length, length),
            scaled(window.width, width),
            scaled(window.corner, width),
            { x: windowX, y: 0 },
          ),
          circleOutline(scaled(build.keyhole, scaled(0.5, buttonSize)), {
            x: keyX,
            y: 0,
          }),
        ],
      ),
      {
        id: "nose",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(nose.root, scaled(0.5, thickness)) },
            {
              y: scaled(nose.length, length),
              outer: scaled(nose.tip, scaled(0.5, probeDiameter)),
            },
          ],
        },
        color: colors.case,
      },
      roundPart(
        "probe",
        scaled(0.5, probeDiameter),
        quantity<Dimension>("probeLength"),
        colors.probe,
      ),
      boxPart(
        "screen",
        screenLength,
        scaled(screen.thickness, thickness),
        screenWidth,
        colors.screen,
      ),
      roundPart(
        "key",
        scaled(0.5, buttonSize),
        sum(cover, scaled(0.5, travel)),
        colors.key,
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
    fits: [{ parts: ["nose", "probe"], depth: scaled(0.5, probeDiameter) }],
    joints: [
      {
        id: "button",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: { part: "key", align: { y: "max" }, facing: UP },
        travel,
        carries: ["key"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "buttonPad",
        at: { part: "key", align: { y: "max" }, facing: UP },
        radius: scaled(0.5, buttonSize),
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "body",
          offset: { x: scaled(grip.along, length) },
          facing: UP,
        },
        aperture: width,
        length: scaled(grip.length, length),
      },
      {
        id: "probeTip",
        surface: { type: "point" },
        at: {
          part: "probe",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "face",
        at: { part: "screen", align: { y: "max" }, facing: UP },
        width: screenLength,
        depth: screenWidth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
