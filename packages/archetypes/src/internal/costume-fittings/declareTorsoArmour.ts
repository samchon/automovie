import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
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
  /** A share of a size. */
  const share = (of: number, factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { of: 1 } }] },
      { of },
    );
  const height: number =
    mail || measure === undefined
      ? values.height
      : AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
          a: measure.shoulderHeight,
          b: measure.waistHeight,
        });
  const breadth: number =
    measure === undefined
      ? share(values.width, mail ? spread : 1)
      : measure.chestBreadth;
  const girth: number =
    measure === undefined ? values.depth : measure.chestDepth;
  // The sheet of solid steel that weighs a mail shirt's mass over its cover.
  const wall: number = mail
    ? AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: 0.5, powers: { mass: 1, density: -1, cover: -1 } },
          ],
        },
        {
          mass: values.mass,
          density: AutoMovieArchetypeDensity.STEEL,
          cover: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1 - neck * shoulder, powers: { height: 1, breadth: 1 } },
                { factor: 1 - arm, powers: { height: 1, girth: 1 } },
              ],
            },
            { height, breadth, girth },
          ),
        },
      )
    : values.thickness;
  /** A trunk's outer size round the plate or the sheet. */
  const round = (size: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { size: 1 } },
          { factor: 2, powers: { wall: 1 } },
        ],
      },
      { size, wall },
    );
  // A fitted piece lies round the trunk; a catalogue one is as large as its record.
  const width: number = measure === undefined ? breadth : round(breadth);
  const depth: number = measure === undefined ? girth : round(girth);
  const panel: number = share(height, 1 - shoulder);
  const strap = {
    width: share(width, (1 - neck) / 2),
    height: share(height, shoulder),
  };
  const flank = {
    height: share(height, 1 - arm),
    depth: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { depth: 1 } },
          { factor: -2, powers: { wall: 1 } },
        ],
      },
      { depth, wall },
    ),
  };
  const look = mail
    ? ({ color: "#6f757b", surface: "steel" } as const)
    : ARMOUR_PLATE;
  const reach = {
    x: AutoMovieCoreModelCompiler.derive(HALF, { a: width }),
    y: share(height, -0.5),
    z: AutoMovieCoreModelCompiler.derive(HALF, { a: depth }),
  };
  const faces = [
    { id: "front", z: reach.z, face: "max" },
    { id: "back", z: -reach.z, face: "min" },
  ] as const;
  const sides = [
    { id: "left", x: reach.x, face: "max" },
    { id: "right", x: -reach.x, face: "min" },
  ] as const;
  return {
    parts: [
      ...faces.flatMap((face): IAutoMovieModelElement[] => [
        {
          id: face.id,
          ...look,
          shape: { type: "box", width, height: panel, depth: wall },
        },
        ...sides.map(
          (side): IAutoMovieModelElement => ({
            id: `${face.id}-${side.id}-shoulder`,
            ...look,
            shape: {
              type: "box",
              width: strap.width,
              height: strap.height,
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
            height: flank.height,
            depth: flank.depth,
          },
        }),
      ),
    ],
    connections: [
      ...faces.flatMap((face): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { y: reach.y, z: face.z } },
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
          parent: { part: null, offset: { x: side.x, y: reach.y } },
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
