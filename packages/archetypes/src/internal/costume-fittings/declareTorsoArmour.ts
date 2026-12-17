import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import { ARMOUR_TORSO_COVER } from "./ARMOUR_TORSO_COVER";
import type { IArmourShell } from "./IArmourShell";

/**
 * A cuirass or a mail shirt: a front and a back with two shoulders beside the
 * neck, and two sides up to the armpits. A shirt's sleeves are left out, since
 * one rigid shell on the chest cannot move them with the arms.
 *
 * A mail shirt's wall is the sheet of solid steel that weighs its mass over this
 * cover, not a measurement of its wire or weave.
 *
 * @param measure The wearer's measures in metres; absent for a catalogue piece.
 */
export function declareTorsoArmour(
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  kind: "cuirass" | "mail",
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  const mail: boolean = kind === "mail";
  const { neck, shoulder, arm, spread } = ARMOUR_TORSO_COVER;
  const height: number =
    mail || measure === undefined
      ? values.height
      : measure.shoulderHeight - measure.waistHeight;
  const breadth: number =
    measure === undefined
      ? values.width * (mail ? spread : 1)
      : measure.chestBreadth;
  const girth: number =
    measure === undefined ? values.depth : measure.chestDepth;
  const wall: number = mail
    ? values.mass /
      (AutoMovieArchetypeDensity.STEEL *
        2 *
        height *
        (breadth * (1 - neck * shoulder) + girth * (1 - arm)))
    : values.thickness;
  // A fitted piece lies round the trunk; a catalogue one is as large as its record.
  const width: number = measure === undefined ? breadth : breadth + 2 * wall;
  const depth: number = measure === undefined ? girth : girth + 2 * wall;
  const look = mail
    ? ({ color: "#6f757b", surface: "steel" } as const)
    : ARMOUR_PLATE;
  const faces = [
    { id: "front", z: depth / 2, face: "max" },
    { id: "back", z: -depth / 2, face: "min" },
  ] as const;
  const sides = [
    { id: "left", x: width / 2, face: "max" },
    { id: "right", x: -width / 2, face: "min" },
  ] as const;
  return {
    parts: [
      ...faces.flatMap((face): IAutoMovieModelElement[] => [
        {
          id: face.id,
          ...look,
          shape: {
            type: "box",
            width,
            height: height * (1 - shoulder),
            depth: wall,
          },
        },
        ...sides.map(
          (side): IAutoMovieModelElement => ({
            id: `${face.id}-${side.id}-shoulder`,
            ...look,
            shape: {
              type: "box",
              width: (width * (1 - neck)) / 2,
              height: height * shoulder,
              depth: wall,
            },
          }),
        ),
      ]),
      ...sides.map(
        (side): IAutoMovieModelElement => ({
          id: side.id,
          ...look,
          shape: {
            type: "box",
            width: wall,
            height: height * (1 - arm),
            depth: depth - 2 * wall,
          },
        }),
      ),
    ],
    connections: [
      ...faces.flatMap((face): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { y: -height / 2, z: face.z } },
          child: { part: face.id, align: { y: "min", z: face.face } },
        },
        ...sides.map(
          (side): IAutoMovieModelConnection => ({
            parent: { part: face.id, align: { x: side.face, y: "max" } },
            child: {
              part: `${face.id}-${side.id}-shoulder`,
              align: { x: side.face, y: "min" },
            },
          }),
        ),
      ]),
      ...sides.map(
        (side): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x: side.x, y: -height / 2 } },
          child: { part: side.id, align: { x: side.face, y: "min" } },
        }),
      ),
    ],
    derived: {
      ...(measure === undefined ? {} : { height, width, depth }),
      ...(mail ? { thickness: wall } : {}),
    },
  };
}
