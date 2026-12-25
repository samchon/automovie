import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { SEATBELT_TONGUE_COLORS } from "./SEATBELT_TONGUE_COLORS";
import { SEATBELT_TONGUE_REFERENCE } from "./SEATBELT_TONGUE_REFERENCE";
import { SEATBELT_TONGUE_UNITS } from "./SEATBELT_TONGUE_UNITS";

/**
 * A steel plate held at a moulded grip, with a slot for the webbing above and a
 * blade below, whose window a buckle's catch enters.
 */
export function createSeatbeltTongueArchetype(
  params: AutoMovieArchetypeSeatbeltTongue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeatbeltTongue.Affordance,
  Dimension
> {
  const { location, id, colors: own, ...fixed } = params;
  const colors = { ...SEATBELT_TONGUE_COLORS, ...own };
  const { slotRib, windowWidth, windowHeight, windowRib } = SEATBELT_TONGUE_REFERENCE;
  const gripHeight = quantity<Dimension>("gripHeight");
  const gripThickness = quantity<Dimension>("gripThickness");
  const slotHeight = quantity<Dimension>("slotHeight");
  const rib = quantity<Dimension>("slotRib");
  const slotFoot: Value = sum(gripHeight, rib);
  const slotHead: Value = sum(slotFoot, slotHeight);
  const top: Value = sum(slotHead, rib);
  const foot: Value = scaled(-1, quantity<Dimension>("bladeLength"));
  const windowFoot: Value = difference(
    quantity<Dimension>("windowRib"),
    quantity<Dimension>("bladeLength"),
  );
  const head: Value = scaled(0.5, quantity<Dimension>("width"));
  const blade: Value = scaled(0.5, quantity<Dimension>("bladeWidth"));
  return {
    type: "model",
    location,
    id: id ?? "seatbeltTongue",
    name: "seat belt tongue",
    draw: withReference<Dimension>(
      {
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
          {
            terms: { bladeWidth: 1, windowWidth: -1 },
            minimum: 0,
            reason: "The blade goes round its window.",
          },
          {
            terms: { bladeLength: 1, windowRib: -1, windowHeight: -1 },
            minimum: 0,
            reason: "The blade's window lies below its shoulder.",
          },
        ],
      },
      { slotRib, windowWidth, windowHeight, windowRib },
    ),
    parts: [
      {
        id: "plate",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, blade), y: foot },
            { x: blade, y: foot },
            { x: blade, y: 0 },
            { x: head, y: 0 },
            { x: head, y: top },
            { x: scaled(-1, head), y: top },
            { x: scaled(-1, head), y: 0 },
            { x: scaled(-1, blade), y: 0 },
          ],
          holes: [
            opening(quantity("slotWidth"), slotFoot, slotHead),
            opening(
              quantity("windowWidth"),
              windowFoot,
              sum(windowFoot, quantity<Dimension>("windowHeight")),
            ),
          ],
          depth: quantity<Dimension>("thickness"),
        },
        color: colors.plate,
        surface: "steel",
        density: MATERIAL_DENSITIES.steel,
      },
      {
        id: "grip",
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height: gripHeight,
          depth: gripThickness,
        },
        color: colors.grip,
        density: MATERIAL_DENSITIES.abs,
      },
    ],
    // The grip is moulded round the plate.
    fits: [{ parts: ["plate", "grip"], depth: scaled(0.5, gripThickness) }],
    connections: [
      { parent: { part: null }, child: { part: "plate" } },
      { parent: { part: null }, child: { part: "grip", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "tip",
        at: {
          part: null,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "mouth",
        at: {
          part: null,
          offset: {
            y: sum<Dimension>(slotFoot, scaled<Dimension>(0.5, slotHeight)),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: gripThickness,
        length: gripHeight,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeSeatbeltTongue.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** An opening through the plate's middle, `width` across between two heights. */
function opening(
  width: Value,
  from: Value,
  to: Value,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, Dimension>[] {
  const left: Value = scaled(-0.5, width);
  const right: Value = scaled(0.5, width);
  return [
    { x: left, y: from },
    { x: right, y: from },
    { x: right, y: to },
    { x: left, y: to },
  ];
}
