import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeCamera.Dimension;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

/**
 * A compact camera with a grip bar and a lens barrel.
 *
 * The round bar is as thick as the body and stands on the photographer's right,
 * at `-X`, joined to it by a shoulder. The shutter key sits in the bar's top,
 * the lens glass lies back in the open barrel and the display is on the rear.
 *
 * @reference [Canon India, article 8000009200](https://in.canon/en/support/8000009200):
 *   the left thumb on the camera's side and the index finger under it, which place
 *   `support`.
 */
export function declareCamera(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypeCamera.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeCamera.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCamera.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const { display, lens, shutter, viewfinder } = build;
  const grip = scaled(0.5, thickness);
  const edge = scaled(-0.5, width);
  const barX = sum(edge, grip);
  const barrel = difference(quantity<Dimension>("depth"), thickness);
  const barrelRadius = scaled(scaled<never>(0.5, lens.diameter), height);
  const bore = scaled(lens.glass, barrelRadius);
  // The shutter key's well narrows to its floor under the key's stroke.
  const keyDepth = scaled(shutter.depth, thickness);
  const travel = scaled(shutter.travel, thickness);
  const well = scaled(scaled<never>(0.5, shutter.diameter), thickness);
  const mouth = difference(height, sum(keyDepth, scaled(shutter.room, travel)));
  const lensAt = {
    x: sum(grip, scaled(lens.x ?? 0, width)),
    y: scaled(sum<never>(0.5, lens.y ?? 0), height),
    z: grip,
  };
  const marks = [
    paintedMark<Dimension>(
      "display",
      "body",
      "back",
      // A sheet on the back is seen from behind, so its `+X` is the model's `-X`.
      rectangleOutline(scaled(display.width, width), scaled(display.height, height), {
        x: scaled(scaled<never>(-1, display.x ?? 0), width),
        y: scaled(display.y ?? 0, height),
      }),
      colors.display,
    ),
    ...(viewfinder === null
      ? []
      : ([
          ["viewfinderFront", "front", 1],
          ["viewfinderRear", "back", -1],
        ] as const).map(([id, side, sign]) =>
          paintedMark<Dimension>(
            id,
            "body",
            side,
            rectangleOutline(
              scaled(viewfinder.width, width),
              scaled(viewfinder.height, height),
              {
                x: scaled(scaled<never>(sign, viewfinder.x), width),
                y: scaled(difference<never>(viewfinder.y, 0.5), height),
              },
            ),
            colors.glass,
          ),
        )),
  ];
  return {
    ...header,
    name: "compact camera",
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: difference(width, thickness),
          height,
          depth: thickness,
        },
        color: colors.body,
      },
      {
        id: "grip",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: grip, inner: 0 },
            { y: difference(mouth, travel), outer: grip, inner: 0 },
            { y: mouth, outer: grip, inner: well },
            { y: height, outer: grip, inner: well },
          ],
        },
        color: colors.body,
      },
      {
        // It fills the wedges between the round bar and the flat body.
        id: "shoulder",
        shape: {
          type: "box",
          width: scaled(build.shoulderWidth, thickness),
          height,
          depth: scaled(build.shoulder, thickness),
        },
        color: colors.body,
      },
      roundPart("shutterKey", scaled(shutter.key, well), keyDepth, colors.key),
      roundPart("lens", barrelRadius, barrel, colors.barrel, bore),
      roundPart("lensGlass", bore, scaled(difference<never>(1, lens.set), barrel), colors.glass),
      ...marks.map(({ part }) => part),
    ],
    connections: [
      placeAt("body", { x: grip }, { y: "min" }),
      placeAt("grip", { x: barX }),
      placeAt("shoulder", { x: sum(edge, thickness) }, { x: "max", y: "min" }),
      placeAt("shutterKey", { x: barX, y: height }, { y: "max" }),
      placeAt("lens", lensAt, undefined, FORWARD),
      placeAt("lensGlass", lensAt, undefined, FORWARD),
      ...marks.map(({ connection }) => connection),
    ],
    fits: [
      { parts: ["grip", "shoulder"], depth: scaled(build.shoulderWidth, thickness) },
    ],
    joints: [
      {
        id: "button",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: { part: "shutterKey", align: { y: "max" } },
        travel,
        carries: ["shutterKey"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "grip",
          align: { y: "center" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: thickness,
        length: height,
      },
      // The thumb on the left side and the index finger underneath brace the
      // lower outer edge. The approach
      // is vertical, so the case's height is the aperture and the frame stands
      // at mid height. The front half of the edge leaves room for the hand ahead
      // of the photographer's face.
      {
        id: "support",
        symmetry: "none",
        at: {
          part: "body",
          align: { x: "max" },
          offset: { z: scaled(0.25, thickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: height,
        length: grip,
      },
      {
        id: "lens",
        at: {
          part: "lens",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "face",
        at: {
          part: "body",
          align: { z: "min" },
          offset: {
            x: scaled(display.x ?? 0, width),
            y: scaled(display.y ?? 0, height),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: scaled(display.width, width),
        depth: scaled(display.height, height),
      },
      ...(viewfinder === null
        ? []
        : [
            {
              id: "viewfinder" as const,
              at: {
                part: "body",
                align: { y: "min" as const, z: "min" as const },
                offset: {
                  x: scaled(viewfinder.x, width),
                  y: scaled(viewfinder.y, height),
                },
                facing: {
                  out: { x: 0, y: 0, z: -1 },
                  along: { x: -1, y: 0, z: 0 },
                },
              },
              width: scaled(viewfinder.width, width),
              depth: scaled(viewfinder.height, height),
            },
          ]),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
