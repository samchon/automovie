import type { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import type { IKendoPiece } from "./IKendoPiece";
import { kendoPad } from "./kendoPad";
import { SPORT_COLORS } from "./SPORT_COLORS";

type Dimension = AutoMovieArchetypeKendoTare.Dimension;

/** The belt's three panels, each with the front flap that hangs from it. */
const PANELS = [
  { panel: "beltLeft", flap: "leftFlap", hang: "hangLeft", wrap: "wrapLeft" },
  { panel: "belt", flap: "middleFlap", hang: "hangMiddle", wrap: null },
  {
    panel: "beltRight",
    flap: "rightFlap",
    hang: "hangRight",
    wrap: "wrapRight",
  },
] as const;

/** The two side panels, each with the rear flap under it. */
const SIDES = [
  {
    side: 1,
    panel: "beltLeft",
    rear: "rearLeftFlap",
    wrap: "wrapLeft",
    hang: "hangLeft",
    hangRear: "hangRearLeft",
    inner: "min",
    outer: "max",
  },
  {
    side: -1,
    panel: "beltRight",
    rear: "rearRightFlap",
    wrap: "wrapRight",
    hang: "hangRight",
    hangRear: "hangRearRight",
    inner: "max",
    outer: "min",
  },
] as const;

/**
 * The tare: a padded belt across the lower abdomen, whose two sides wrap round
 * the hips, three front flaps and the two smaller ones behind their gaps. Every
 * flap swings forward with the thigh under it.
 */
export function declareKendoTare(
  params: AutoMovieArchetypeKendoTare.IParams,
): IKendoPiece<AutoMovieArchetypeKendoTare.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.kendoTare, ...params.colors };
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const pad = quantity<Dimension>("padThickness");
  const turn = quantity<Dimension>("beltTurn");
  const padded = kendoPad(params, colors.pad);
  return {
    parts: [
      ...PANELS.map(({ panel }) => ({
        id: panel,
        ...padded,
        shape: {
          type: "box" as const,
          width: scaled(1 / 3, quantity<Dimension>("width")),
          height: quantity<Dimension>("beltHeight"),
          depth,
        },
      })),
      ...PANELS.map(({ flap }) => ({
        id: flap,
        ...padded,
        shape: {
          type: "box" as const,
          width: quantity<Dimension>("flapWidth"),
          height,
          depth: pad,
        },
      })),
      ...SIDES.map(({ rear }) => ({
        id: rear,
        ...padded,
        shape: {
          type: "box" as const,
          width: quantity<Dimension>("rearFlapWidth"),
          height: quantity<Dimension>("rearFlapHeight"),
          depth: pad,
        },
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "belt", align: { z: "min" } } },
      // A side turns about the edge that lies on the abdomen, so that the two
      // panels open in front and never enter one another.
      ...SIDES.map(({ side, panel, inner, outer }) => ({
        parent: {
          part: "belt",
          align: { x: outer, z: "min" as const },
          turn: { y: scaled(side, turn) },
        },
        child: { part: panel, align: { x: inner, z: "min" as const } },
      })),
      ...PANELS.map(({ panel, flap }) => ({
        parent: { part: panel, align: { z: "max" as const } },
        child: {
          part: flap,
          align: { y: "max" as const, z: "min" as const },
        },
      })),
      ...SIDES.map(({ panel, rear, inner }) => ({
        parent: {
          part: panel,
          align: { x: inner, y: "min" as const, z: "max" as const },
        },
        child: {
          part: rear,
          align: { x: inner, y: "max" as const, z: "max" as const },
        },
      })),
    ],
    // A positive travel wraps a side further back round the hip and lifts a
    // flap forward. A rear flap pushes the front one before it.
    joints: [
      ...SIDES.map(({ side, panel, wrap, inner }) => ({
        id: wrap,
        kind: "hinge" as const,
        at: {
          part: panel,
          align: { x: inner, z: "min" as const },
          facing: {
            out: { x: 0, y: side, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        carries: [panel],
        rides: null,
        travel: quantity<Dimension>("beltBend"),
        reverse: turn,
      })),
      ...PANELS.map(({ flap, hang, wrap }) => ({
        id: hang,
        kind: "hinge" as const,
        at: {
          part: flap,
          align: { y: "max" as const, z: "min" as const },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        carries: [flap],
        rides: wrap,
        travel: quantity<Dimension>("flapSwing"),
      })),
      ...SIDES.map(({ rear, hangRear, wrap }) => ({
        id: hangRear,
        kind: "hinge" as const,
        at: {
          part: rear,
          align: { y: "max" as const, z: "max" as const },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        carries: [rear],
        rides: wrap,
      })),
    ],
    // A rear flap swings with the front one beside it.
    rig: { couplings: SIDES.map(({ hang, hangRear }) => geared<Dimension>(hangRear, hang)) },
    relations: [
      {
        type: "apart",
        things: PANELS.map(({ flap }) => flap),
        from: [
          ...PANELS.flatMap(({ panel, flap }) => [panel, flap]),
          ...SIDES.map(({ rear }) => rear),
        ],
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
      },
    ]),
  };
}
