import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import type { HumanLimbTape } from "./limb/HumanLimbTape";
import { sketchHumanBody } from "./limb/sketchHumanBody";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/**
 * Draw every part of one person's skin on the person's joints.
 *
 * The preset's own sketches are carried there. The trunk, the arm and the leg
 * are drawn from the girths and go on into its head, hand and foot. A preset
 * without a hand and a foot is a head alone.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param carry New place of each point of the preset on the person.
 */
export function sketchHumanSkin(
  { parts, joints: drawn }: Pick<IHumanLoftPreset, "parts" | "joints">, joints: IHumanLoftPreset["joints"],
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>, carry: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
): Readonly<Record<string, ISketch>> {
  const sketches: Record<string, ISketch> = Object.fromEntries(Object.entries(parts).map(([name, part]) => {
    const { rows, start, end, ...rest } = placeHumanLoftPart(part, drawn);
    return [name, {
      ...rest, rows: rows.map((row) => row.map(carry)), ...(start && { start: carry(start) }), ...(end && { end: carry(end) }),
    }];
  }));
  const { head, hand, foot, ...rest } = sketches;
  return head && hand && foot ? { ...rest, ...sketchHumanBody(joints, body, { head, hand, foot }) } : sketches;
}
