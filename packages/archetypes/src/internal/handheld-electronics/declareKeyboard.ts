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
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IKeyField } from "./IKeyField";

type Dimension = AutoMovieArchetypeDesktopKeyboard.Dimension;

/**
 * A level board with its typing edge toward `+Z`: a frame on a bottom plate, and
 * the caps of its key blocks pressing down in an opening of the frame for each block.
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
  const middle = difference<Dimension>(
    scaled(0.5, depth),
    sum(margin, palmRest + (field.depth * pitch) / 2),
  );
  const travel = scaled(build.press, height);
  const cap = scaled(1 - build.floor - build.room * build.press, height);
  // A typist's fingers rest on and reach along the home row from `a` to `;`.
  const [a, semicolon] = ["a", ";"].map((site) => field.keys.find((key) => key.site === site));
  const keys = field.keys.map((key) => ({
    ...key,
    place: {
      x: key.x * pitch,
      y: height,
      z: sum<Dimension>(middle, key.row * pitch),
    },
  }));
  return {
    ...header,
    name: look.name,
    parts: [
      extrudedPart(
        "base",
        rectangleOutline(width, depth),
        scaled(1 - build.floor - build.proud, height),
        look.board,
        [
          ...field.blocks.map((block) =>
            rectangleOutline<Dimension>(block.width * pitch, block.depth * pitch, {
              x: block.x * pitch,
              y: sum<Dimension>(middle, block.row * pitch),
            }),
          ),
          ...openings,
        ],
      ),
      {
        id: "bottom",
        shape: { type: "box", width, height: scaled(build.floor, height), depth },
        color: look.board,
      },
      ...keys.map((key) => ({
        id: `${key.name}Cap`,
        shape: {
          type: "box" as const,
          width: (key.width - build.gap) * pitch,
          height: cap,
          depth: (key.depth - build.gap) * pitch,
        },
        color: look.key,
      })),
    ],
    connections: [
      // Laid level, the outline's `+Y` is the typist's side.
      placeAt(
        "base",
        { y: scaled((1 + build.floor - build.proud) / 2, height) },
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
        depth: field.depth * pitch,
      },
      ...(a === undefined || semicolon === undefined
        ? []
        : [
            {
              id: "homeRow" as const,
              at: {
                part: null,
                offset: {
                  x: ((a.x + semicolon.x) / 2) * pitch,
                  y: height,
                  z: sum<Dimension>(middle, a.row * pitch),
                },
              },
              width: (semicolon.x - a.x + 1) * pitch,
              depth: pitch,
            },
          ]),
      ...keys.map((key) => {
        // A finger aims at one pitch of a character's key and at the whole of
        // any other.
        const whole = key.site === key.name;
        return {
          id: key.site,
          at: { part: null, offset: key.place },
          rides: `${key.name}Press` as const,
          width: (whole ? key.width : 1) * pitch,
          depth: (whole ? key.depth : 1) * pitch,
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
