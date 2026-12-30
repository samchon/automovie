import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IKeyField } from "./IKeyField";
import { keyboardLayout } from "./keyboardLayout";

/**
 * A level board with its typing edge toward `+Z`: a frame on a bottom plate, and
 * the caps of its key blocks pressing down in an opening of the frame along the border of each block.
 * The keys stand centred across the board and start a margin behind the typing edge.
 *
 * @param look The model's readable name and the colours of board and caps.
 * @param build Its floor, how proud the caps stand, their stroke, the gaps and the pitch.
 * @param field The keys, laid in pitches.
 * @param palmRest Depth of a palm rest strip in front of the keys, metres.
 * @param openings Further openings of the frame, seen from above with `+Y`
 *   toward the typist.
 */
export function declareKeyboard(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  look: Readonly<Record<"name" | "board" | "key", string>>,
  build: AutoMovieArchetypeDesktopKeyboard.IBuild,
  field: IKeyField,
  palmRest: number = 0,
  openings: readonly (readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[])[] = [],
): IAutoMovieModelDeclaration<AutoMovieArchetypeDesktopKeyboard.Affordance, Dimension> {
  const { pitch } = build;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const layout = keyboardLayout<Dimension>({ depth, height, margin }, build, field, palmRest);
  const { middle, cap, stroke: travel, home } = layout;
  const keys = layout.keys.map((key) => ({
    ...key,
    place: { x: key.x, y: height, z: sum<Dimension>(middle, key.z) },
  }));
  return {
    ...header,
    name: look.name,
    parts: [
      {
        id: "base",
        shape: {
          type: "extrusion",
          outer: rectangleOutline(width, depth),
          depth: layout.boardHeight,
          holes: openings,
          rectangularHoles: layout.openings,
        },
        color: look.board,
      },
      {
        id: "bottom",
        shape: { type: "box", width, height: layout.floor, depth },
        color: look.board,
      },
      ...keys.map((key) => ({
        id: `${key.name}Cap`,
        shape: {
          type: "box" as const,
          width: key.width,
          height: cap,
          depth: key.depth,
        },
        color: look.key,
      })),
    ],
    connections: [
      // Laid level, the outline's `+Y` is the typist's side.
      placeAt(
        "base",
        { y: layout.boardCentre },
        undefined,
        { x: 90 },
      ),
      placeAt("bottom", {}, { y: "min" }),
      ...keys.map(({ name, place }) =>
        placeAt<Dimension>(`${name}Cap`, place, { y: "max" }),
      ),
    ],
    joints: keys.map(({ name }) => ({
      id: `${name}Press` as const,
      kind: "slider" as const,
      axis: PRESSED,
      label: "button",
      at: { part: `${name}Cap`, align: { y: "max" as const } },
      travel,
      carries: [`${name}Cap`],
      rides: null,
    })),
    sites: touching([
      {
        id: "keys",
        at: { part: null, offset: { y: height, z: middle } },
        width: difference(width, scaled(2, margin)),
        depth: layout.depth,
      },
      ...(home === undefined
        ? []
        : [
            {
              id: "homeRow" as const,
              at: {
                part: null,
                offset: {
                  x: home.x,
                  y: height,
                  z: home.z,
                },
              },
              width: home.width,
              depth: pitch,
            },
          ]),
      ...keys.map((key) => {
        // A finger aims at one pitch of a character's key and at the whole of
        // any other.
        return {
          id: key.site,
          at: { part: null, offset: key.place },
          rides: `${key.name}Press` as const,
          width: key.faceWidth,
          depth: key.faceDepth,
        };
      }),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeDesktopKeyboard.Dimension;
