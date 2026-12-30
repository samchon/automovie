import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { sheetOf } from "../yielding-parts/sheetOf";

/**
 * Two flaps at each outer door, which meet in its middle. They lie open along the
 * way into the tent, each fast along its seam behind a jamb.
 *
 * A flap of measured cloth is limp, and whoever takes its edge draws it. Without the
 * measures it turns about its seam as one piece.
 *
 * @param cloth What was measured of the canvas.
 * @param color The color of the outer tent.
 */
export function declareTentDoors(
  cloth: AutoMovieArchetypeTent.IParams["cloth"],
  color: string,
): Pick<Declaration, "parts"> & {
  connections: NonNullable<Declaration["connections"]>;
  joints: NonNullable<Declaration["joints"]>;
  sites: NonNullable<Declaration["sites"]>;
} {
  const canvas = quantity<Dimension>("canvas");
  const door = quantity<Dimension>("door");
  const wide = scaled<Dimension>(0.5, quantity<Dimension>("doorWidth"));
  const flaps = ENDS.flatMap(([end, z]) =>
    SIDES.map(([side, x]) => ({
      x,
      z,
      part: `flap${end}${side}`,
      joint: `${end === "Front" ? "front" : "back"}${side}Flap` as const,
      seam: {
        x: scaled<Dimension>(x, wide),
        z: scaled<Dimension>(
          z,
          difference<Dimension>(
            scaled<Dimension>(0.5, quantity<Dimension>("base")),
            canvas,
          ),
        ),
      },
    })),
  );
  return {
    parts: flaps.map(({ part, joint }) => ({
      ...boxPart<Dimension>(part, canvas, door, wide, color),
      ...sheetOf(cloth, "y", [`${joint}Seam`]),
    })),
    connections: flaps.map(({ part, seam, x, z }) =>
      placeAt<Dimension>(part, seam, { x: x === 1 ? "min" : "max", y: "min", z: z === 1 ? "max" : "min" }),
    ),
    joints:
      cloth === undefined
        ? flaps.map(({ part, joint, seam, x, z }) => ({
            id: joint,
            kind: "hinge" as const,
            at: {
              part: null,
              offset: seam,
              // A positive turn draws the flap across the door.
              facing: { out: { x: 0, y: x === z ? 1 : -1, z: 0 }, along: { x: 0, y: 0, z: z === 1 ? -1 : 1 } },
            },
            travel: 90,
            carries: [part],
            rides: null,
          }))
        : [],
    sites: flaps.flatMap(({ part, joint, x, z }) => [
      ...(cloth === undefined
        ? []
        : [
            {
              id: `${joint}Seam` as const,
              at: {
                part,
                align: { z: z === 1 ? ("max" as const) : ("min" as const) },
                facing: { out: { x: 0, y: 0, z }, along: { x: 0, y: 1, z: 0 } },
              },
              length: door,
            },
          ]),
      {
        id: `${joint}Edge` as const,
        at: {
          part,
          align: { z: z === 1 ? ("min" as const) : ("max" as const) },
          facing: { out: { x: -x, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: canvas,
        length: door,
      },
    ]),
  };
}
type Dimension = AutoMovieArchetypeTent.Dimension;

type Declaration = IAutoMovieModelDeclaration<AutoMovieArchetypeTent.Affordance, Dimension>;

const SIDES = [
  ["Left", 1],
  ["Right", -1],
] as const;
const ENDS = [
  ["Front", 1],
  ["Back", -1],
] as const;
