import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { PAY_STATION_BUILD } from "./PAY_STATION_BUILD";
import { PAY_STATION_COLORS } from "./PAY_STATION_COLORS";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { declareServiceSides } from "./declareServiceSides";
import { drawMachine } from "./drawMachine";
import { ofDensity } from "./ofDensity";

type Dimension = AutoMovieArchetypeMachine.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const BUTTONS = ["keyPlus", "keyMinus", "keyCancel", "keyOk"] as const;
const SLOTS = ["coinSlot", "cardReader", "ticket"] as const;

/**
 * A parking pay station whose raised head has a display, buttons, slots for
 * coins and a card and the ticket's outlet.
 */
export function createPayStationArchetype(
  params: AutoMovieArchetypePayStation.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePayStation.Affordance,
  Dimension
> {
  const {
    density,
    fittingDensity,
    spacer,
    head,
    pocket,
    display,
    button,
    ...build
  } = {
    ...PAY_STATION_BUILD,
    ...params.build,
  };
  const colors = { ...PAY_STATION_COLORS, ...params.colors };
  const cabinet = declareServiceCabinet(colors.cabinet, density);
  const buttons = BUTTONS.map((id) => ({ id, ...build.buttons[id] }));
  const slots = SLOTS.map((id) => ({ id, ...build.slots[id] }));
  const face: number = head.depth / 2;
  const middle = (y: number) =>
    sum<Dimension>(quantity("height"), spacer + head.height / 2 + y);
  const out = { x: 0, y: 0, z: 1 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "payStation",
    name: "pay station",
    draw: drawMachine("payStation", params, seed),
    parts: [
      ...cabinet.parts,
      ...ofDensity<Dimension>(fittingDensity, [
        {
          id: "spacer",
          shape: {
            type: "box",
            width: quantity("width"),
            height: spacer,
            depth: quantity("depth"),
          },
          color: colors.cabinet,
        },
        {
          id: "head",
          shape: {
            type: "box",
            width: head.width,
            height: head.height,
            depth: head.depth - pocket,
          },
          color: colors.cabinet,
        },
        {
          id: "head-front",
          shape: {
            type: "extrusion",
            outer: rectangleOutline<Dimension>(head.width, head.height),
            holes: [display, ...slots].map(({ x, y, width, height }) =>
              rectangleOutline<Dimension>(width, height, { x, y }),
            ),
            depth: pocket,
          },
          color: colors.cabinet,
        },
        {
          id: "display",
          shape: {
            type: "box",
            width: display.width,
            height: display.height,
            depth: pocket - display.recess,
          },
          color: colors.display,
        },
        ...buttons.map(
          ({ id, x, y }): Node<IAutoMovieModelElement> => ({
            id: `${id}-cap`,
            shape: {
              type: "strut",
              radius: button.radius,
              from: { part: null, offset: { x, y: middle(y), z: face } },
              to: {
                part: null,
                offset: { x, y: middle(y), z: face + button.proud },
              },
            },
            color: colors.button,
          }),
        ),
      ]),
    ],
    connections: [
      ...cabinet.connections,
      placeAt<Dimension>("spacer", { y: quantity("height") }, { y: "min" }),
      placeAt<Dimension>("head", { y: middle(0), z: -face }, { z: "min" }),
      placeAt<Dimension>("head-front", { y: middle(0), z: face }, { z: "max" }),
      placeAt<Dimension>(
        "display",
        { x: display.x, y: middle(display.y), z: face - display.recess },
        { z: "max" },
      ),
    ],
    joints: buttons.map(
      ({
        id,
        x,
        y,
      }): Node<
        IAutoMovieModelJoint<AutoMovieArchetypePayStation.Affordance>
      > => ({
        id,
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: null,
          offset: { x, y: middle(y), z: face + button.proud },
          facing: { out },
        },
        travel: button.travel,
        carries: [`${id}-cap`],
        rides: null,
      }),
    ),
    sites: touching([
      ...declareServiceSides(),
      {
        id: "face",
        at: { part: "display", align: { z: "max" }, facing: { out } },
        width: display.width,
        depth: display.height,
      },
      ...slots.map(
        ({
          id,
          x,
          y,
        }): Node<
          IAutoMovieModelSite<AutoMovieArchetypePayStation.Affordance>
        > => ({
          id,
          at: {
            part: null,
            offset: { x, y: middle(y), z: face },
            facing: { out },
          },
        }),
      ),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
