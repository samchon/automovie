import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { declarePhone } from "./declarePhone";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** Height share of the front receiver, from the bottom of the case. */
const EARPIECE_HEIGHT = 0.92;
/** Height share of the lateral side button, from the bottom of the case. */
const SIDE_BUTTON_HEIGHT = 0.68;
/** Height share of the selfie grip; authored, not measured. */
const SELFIE_GRIP_HEIGHT = 0.28;
/** Side button's length as a share of the height; authored, not measured. */
const SIDE_BUTTON_LENGTH = 0.07;
/** Side button's width as a share of the thickness; authored, not measured. */
const SIDE_BUTTON_WIDTH = 0.35;
/** Share of the thickness the side button travels; authored, not measured. */
const SIDE_BUTTON_TRAVEL = 0.08;

/** An upright smartphone facing model `+Z`. */
export function createPhoneArchetype(
  params: AutoMovieArchetypePhone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const phone = declarePhone({
    type: "model", location: params.location, id: params.id ?? "device",
    draw: drawHandheldDevice("phone", params, seed),
  });
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const sideButton = {
    part: "body",
    align: { x: "max", y: "min" },
    offset: { y: { operator: "*", left: SIDE_BUTTON_HEIGHT, right: height } },
    facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
  } as const;
  return {
    ...phone,
    joints: [
      {
        id: "sideButton",
        kind: "button",
        at: sideButton,
        travel: { operator: "*", left: SIDE_BUTTON_TRAVEL, right: thickness },
        carries: [],
        rides: null,
      },
    ],
    sites: [
      ...phone.sites!,
      {
        id: "sideButtonPad",
        kind: "surface",
        at: sideButton,
        rides: "sideButton",
        width: { operator: "*", left: SIDE_BUTTON_LENGTH, right: height },
        depth: { operator: "*", left: SIDE_BUTTON_WIDTH, right: thickness },
      },
      {
        id: "earpiece",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min", z: "max" },
          offset: { y: { operator: "*", left: EARPIECE_HEIGHT, right: height } },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: { operator: "*", left: 0.22, right: width },
        depth: { operator: "*", left: 0.025, right: height },
      },
      {
        id: "microphone",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min", z: "max" },
          facing: { out: { x: 0, y: -1, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: { operator: "*", left: 0.18, right: width },
        depth: { operator: "*", left: 0.5, right: thickness },
      },
      {
        id: "topEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "selfiePinch",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          align: { x: "max", y: "min" },
          offset: {
            x: { operator: "*", left: -0.2, right: width },
            y: { operator: "*", left: SELFIE_GRIP_HEIGHT, right: height },
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: { operator: "*", left: 0.35, right: height },
      },
    ],
  };
}
