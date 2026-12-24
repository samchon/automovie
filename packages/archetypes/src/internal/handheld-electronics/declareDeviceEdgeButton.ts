import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IDeviceEdgeButton } from "./IDeviceEdgeButton";

/**
 * A key flush with one edge of an upright case, in a plate that fills a recess
 * of the case's frame. The recess leaves room for its stroke, so a pressed key
 * sinks into the edge and enters nothing.
 *
 * @param id The key's part id; its plate is `<id>Plate`.
 * @param edge The case's edge along the model's axes.
 * @param at The key's middle: its height on a side edge, its `X` on the top.
 * @param key Its length along the edge, its size across the case's thickness,
 *   its depth into the case and its stroke.
 * @param frame The frame's depth and its middle along `Z`.
 * @param colors The key's and the plate's flat colours.
 */
export function declareDeviceEdgeButton(
  id: string,
  edge: "x-min" | "x-max" | "y-max",
  at: Length,
  key: Readonly<Record<"length" | "breadth" | "depth" | "travel", Length>>,
  frame: Readonly<Record<"depth" | "z", Length>>,
  colors: Readonly<Record<"key" | "plate", string>>,
): IDeviceEdgeButton {
  const recess = sum(key.depth, scaled(STROKE, key.travel));
  const half = scaled(PLATE / 2, key.length);
  const length = scaled(PLATE, key.length);
  const opening = {
    length: scaled(OPENING, key.length),
    breadth: scaled(OPENING, key.breadth),
  };
  const height = quantity<Dimension>("height");
  const sizes = { breadth: key.breadth, z: frame.z };
  if (edge === "y-max") {
    // The outline runs from right to left along the top.
    const top = scaled(0.5, height);
    const floor = difference(top, recess);
    return {
      notch: [
        { x: sum(at, half), y: top },
        { x: sum(at, half), y: floor },
        { x: difference(at, half), y: floor },
        { x: difference(at, half), y: top },
      ],
      parts: [
        box(id, { x: key.length, y: key.depth, z: sizes.breadth }, colors.key),
        extrudedPart<Dimension>(
          `${id}Plate`,
          rectangleOutline(length, frame.depth),
          recess,
          colors.plate,
          [rectangleOutline(opening.length, opening.breadth)],
        ),
      ],
      connections: [
        placeAt(id, { x: at, y: height, z: sizes.z }, { y: "max" }),
        placeAt(
          `${id}Plate`,
          { x: at, y: difference(height, scaled(0.5, recess)), z: sizes.z },
          undefined,
          { x: 90 },
        ),
      ],
    };
  }
  const sign = edge === "x-max" ? 1 : -1;
  const side = scaled(0.5, quantity<Dimension>("width"));
  const middle = difference(at, scaled(0.5, height));
  const outer = scaled(sign, side);
  const inner = scaled(sign, difference(side, recess));
  // The outline climbs the right edge and descends the left one.
  const from = sign > 0 ? difference(middle, half) : sum(middle, half);
  const to = sign > 0 ? sum(middle, half) : difference(middle, half);
  return {
    notch: [
      { x: outer, y: from },
      { x: inner, y: from },
      { x: inner, y: to },
      { x: outer, y: to },
    ],
    parts: [
      box(id, { x: key.depth, y: key.length, z: sizes.breadth }, colors.key),
      extrudedPart<Dimension>(
        `${id}Plate`,
        rectangleOutline(frame.depth, length),
        recess,
        colors.plate,
        [rectangleOutline(opening.breadth, opening.length)],
      ),
    ],
    connections: [
      placeAt(
        id,
        { x: outer, y: at, z: sizes.z },
        { x: sign > 0 ? "max" : "min" },
      ),
      placeAt(
        `${id}Plate`,
        {
          x: scaled(sign, difference(side, scaled(0.5, recess))),
          y: at,
          z: sizes.z,
        },
        undefined,
        { y: 90 },
      ),
    ],
  };
}
type Dimension = AutoMovieArchetypeDevice.Dimension;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The plate round the key is this much longer than it. */
const PLATE = 1.2;

/** The opening round the key, of the key's own size. */
const OPENING = 1.08;

/** Room for the key's stroke behind it, in strokes. */
const STROKE = 1.5;

/** A plain block centred on its origin. */
function box(
  id: string,
  size: Readonly<Record<"x" | "y" | "z", Length>>,
  color: string,
): IDeviceEdgeButton["parts"][number] {
  return {
    id,
    shape: { type: "box", width: size.x, height: size.y, depth: size.z },
    color,
  };
}
