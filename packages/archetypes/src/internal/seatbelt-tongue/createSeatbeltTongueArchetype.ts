import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SEATBELT_TONGUE_UNITS } from "./SEATBELT_TONGUE_UNITS";

type Dimension = AutoMovieArchetypeSeatbeltTongue.Dimension;

/** Authored steel left above and below the slot, metres. */
const RIB: number = 0.004;

/** A steel plate with a blade below and a slot above, held at a moulded grip. */
export function createSeatbeltTongueArchetype(
  params: AutoMovieArchetypeSeatbeltTongue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeatbeltTongue.Affordance,
  Dimension
> {
  const { location, id, ...fixed } = params;
  const gripHeight = { dimension: "gripHeight" } as const;
  const gripThickness = { dimension: "gripThickness" } as const;
  const slotHeight = { dimension: "slotHeight" } as const;
  const slotFoot = sum<Dimension>(gripHeight, RIB);
  const slotHead = sum<Dimension>(slotFoot, slotHeight);
  const top = sum<Dimension>(slotHead, RIB);
  const foot = scaled<Dimension>(-1, { dimension: "bladeLength" });
  const [head, blade, slot] = (["width", "bladeWidth", "slotWidth"] as const).map(
    (dimension) =>
      ({
        left: scaled<Dimension>(-0.5, { dimension }),
        right: scaled<Dimension>(0.5, { dimension }),
      }) as const,
  );
  return {
    type: "model",
    location,
    id: id ?? "seatbeltTongue",
    name: "seat belt tongue",
    draw: {
      family: "seatbeltTongue",
      units: SEATBELT_TONGUE_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SEATBELT_TONGUE_UNITS, {
        width: "The head carries the slot.",
        thickness: "The plate enters the buckle.",
        slotWidth: "The webbing runs through the slot.",
        slotHeight: "The webbing runs through the slot.",
        bladeWidth: "The blade enters the buckle.",
        bladeLength: "The blade enters the buckle.",
        gripHeight: "Two fingers hold the grip.",
        gripThickness: "Two fingers hold the grip.",
        mass: "The tongue weighs something.",
      }),
      constraints: [
        {
          terms: { width: 1, slotWidth: -1 },
          minimum: 0,
          reason: "The plate goes round the slot.",
        },
        {
          terms: { width: 1, bladeWidth: -1 },
          minimum: 0,
          reason: "The head stops on the buckle's mouth.",
        },
        {
          terms: { gripThickness: 1, thickness: -1 },
          minimum: 0,
          reason: "The grip is moulded round the plate.",
        },
      ],
    },
    parts: [
      {
        id: "plate",
        shape: {
          type: "extrusion",
          outer: [
            { x: blade!.left, y: foot },
            { x: blade!.right, y: foot },
            { x: blade!.right, y: 0 },
            { x: head!.right, y: 0 },
            { x: head!.right, y: top },
            { x: head!.left, y: top },
            { x: head!.left, y: 0 },
            { x: blade!.left, y: 0 },
          ],
          holes: [
            [
              { x: slot!.left, y: slotFoot },
              { x: slot!.right, y: slotFoot },
              { x: slot!.right, y: slotHead },
              { x: slot!.left, y: slotHead },
            ],
          ],
          depth: { dimension: "thickness" },
        },
        color: "#c9ccd1",
        surface: "steel",
      },
      {
        id: "grip",
        shape: {
          type: "box",
          width: { dimension: "width" },
          height: gripHeight,
          depth: gripThickness,
        },
        color: "#22262b",
        // Moulded plastic beside steel, authored.
        density: 0.15,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "plate" } },
      { parent: { part: null }, child: { part: "grip", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "tip",
        kind: "socket",
        at: {
          part: null,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "slot",
        kind: "hook",
        at: {
          part: null,
          offset: { y: sum<Dimension>(slotFoot, scaled<Dimension>(0.5, slotHeight)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: gripThickness,
        length: gripHeight,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
