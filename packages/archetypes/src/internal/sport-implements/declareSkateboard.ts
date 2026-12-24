import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeSkateboard.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

/** Straight edges each rounded corner of an end is drawn with. */
const CORNER_EDGES: number = 6;

/** An axle's axis toward the board's left; a positive turn rolls it forward. */
const AXIS = {
  axes: "model",
  facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
} as const;

/**
 * A flat deck with a kicked nose and tail on two trucks half a wheelbase before
 * and behind its middle, two wheels on each truck's axle, the nose toward -Z.
 */
export function declareSkateboard(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSkateboard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSkateboard.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const wheelbase = quantity<Dimension>("wheelbase");
  const thickness = quantity<Dimension>("thickness");
  const wheel = quantity<Dimension>("wheel");
  const tread = quantity<Dimension>("tread");
  const baseplate = quantity<Dimension>("baseplate");
  const corner = quantity<Dimension>("corner");
  const kick = quantity<Dimension>("kick");
  const pivot = quantity<Dimension>("pivot");
  const lean = quantity<Dimension>("lean");
  const flat = difference(
    difference(quantity<Dimension>("length"), quantity<Dimension>("noseReach")),
    quantity<Dimension>("tailReach"),
  );
  // The straight run of an end between its two rounded corners.
  const tip = difference(width, scaled(2, corner));
  const trucks = [
    { end: "front", stance: "frontStance", z: scaled(-0.5, wheelbase) },
    { end: "back", stance: "rearStance", z: scaled(0.5, wheelbase) },
  ] as const;
  const wheels = trucks.flatMap(
    ({ end }) =>
      [
        { end, side: "left", at: "min", out: -1 },
        { end, side: "right", at: "max", out: 1 },
      ] as const,
  );
  const inset = scaled(0.5, tip);
  // An end's outline: the root on the flat deck, two sides, two rounded corners.
  const kicked = (
    id: string,
    run: Bind<number>,
  ): Bind<IAutoMovieModelElement> => ({
    id,
    color: "#c8a77a",
    shape: {
      type: "extrusion",
      outer: [
        { x: scaled(-0.5, width), y: 0 },
        { x: scaled(0.5, width), y: 0 },
        {
          center: { x: inset, y: difference(run, corner) },
          radii: { x: corner, y: corner },
          from: 0,
          to: 90,
          segments: CORNER_EDGES,
        },
        {
          center: { x: scaled(-1, inset), y: difference(run, corner) },
          radii: { x: corner, y: corner },
          from: 90,
          to: 180,
          segments: CORNER_EDGES,
        },
      ],
      depth: thickness,
    },
  });
  // The nose lies with its `+Z` face up, the tail with its `-Z` face up.
  const noseUp = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: -1, y: 0, z: 0 },
  } as const;
  const tailUp = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "skateboard",
    name: "skateboard",
    draw,
    parts: [
      {
        id: "deck",
        color: "#c8a77a",
        shape: { type: "box", width, height: thickness, depth: flat },
      },
      kicked("nose-kick", quantity<Dimension>("nose")),
      kicked("tail-kick", quantity<Dimension>("tail")),
      ...trucks.map(({ end }) => ({
        id: `truck-${end}`,
        color: "#9aa1a8",
        shape: {
          type: "box" as const,
          width: difference(width, scaled(2, tread)),
          height: quantity<Dimension>("truck"),
          depth: baseplate,
        },
      })),
      // Each axle runs from its truck's end out through the wheel's tread.
      ...wheels.map(({ end, side, at, out }) => ({
        id: `wheel-${end}-${side}`,
        color: "#f2efe6",
        shape: {
          type: "strut" as const,
          radius: scaled(0.5, wheel),
          from: { part: `truck-${end}`, align: { x: at, y: "min" as const } },
          to: {
            part: `truck-${end}`,
            align: { x: at, y: "min" as const },
            offset: { x: scaled(out, tread) },
          },
        },
      })),
    ],
    stands: true,
    connections: [
      {
        parent: { part: null },
        child: { part: "deck", align: { y: "min" } },
      },
      {
        // Bent up about the lower edge of the flat deck's end.
        parent: {
          part: "deck",
          align: { y: "min", z: "min" },
          turn: { x: difference(kick, 90) },
        },
        child: { part: "nose-kick", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "deck",
          align: { y: "min", z: "max" },
          turn: { x: difference(90, kick) },
        },
        child: { part: "tail-kick", align: { y: "min", z: "max" } },
      },
      ...trucks.map(({ end, z }) => ({
        parent: { part: "deck", align: { y: "min" as const }, offset: { z } },
        child: { part: `truck-${end}`, align: { y: "max" as const } },
      })),
    ],
    joints: [
      // A truck turns about its pivot, whose axis runs up toward its own end of
      // the board, so a deck leaned to one side steers both axles to that side.
      ...trucks.map(({ end }) => ({
        id: `${end}Lean` as const,
        kind: "knob" as const,
        at: {
          part: `truck-${end}`,
          turn: {
            x: end === "front" ? difference(pivot, 90) : difference(90, pivot),
          },
        },
        travel: lean,
        reverse: lean,
        carries: [`truck-${end}`],
        rides: null,
      })),
      ...wheels.map(({ end, side }) => ({
        id: `${end}-${side}-spin` as const,
        kind: "knob" as const,
        at: { part: `wheel-${end}-${side}`, ...AXIS },
        travel: 360,
        rollingRadius: scaled(0.5, wheel),
        strength: FREE_AXLE,
        carries: [`wheel-${end}-${side}`],
        rides: `${end}Lean` as const,
      })),
    ],
    sites: touching([
      ...wheels.map(({ end, side }) => ({
        id: `wheel-${end}-${side}` as const,
        kind: "ledge" as const,
        at: {
          part: `truck-${end}`,
          align: {
            x: side === "left" ? ("min" as const) : ("max" as const),
            y: "min" as const,
          },
          offset: {
            x: scaled(side === "left" ? -0.5 : 0.5, tread),
            y: scaled(-0.5, wheel),
          },
        },
        length: tread,
      })),
      ...trucks.map(({ stance, z }) => ({
        id: stance,
        kind: "surface" as const,
        at: { part: "deck", align: { y: "max" as const }, offset: { z } },
        width,
        depth: baseplate,
      })),
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: flat,
      },
      {
        id: "nose",
        kind: "ledge",
        at: {
          part: "nose-kick",
          align: { y: "max", z: "max" },
          facing: noseUp,
        },
        length: tip,
      },
      {
        id: "tail",
        kind: "ledge",
        at: {
          part: "tail-kick",
          align: { y: "max", z: "min" },
          facing: tailUp,
        },
        length: tip,
      },
      {
        id: "tailStrike",
        kind: "ledge",
        at: {
          part: "tail-kick",
          align: { y: "max", z: "max" },
          facing: tailUp,
        },
        length: tip,
      },
      {
        id: "tailStance",
        kind: "surface",
        at: {
          part: "tail-kick",
          align: { y: "max", z: "min" },
          offset: { y: scaled(-1, quantity<Dimension>("pop")) },
          facing: tailUp,
        },
        width: tip,
        depth: scaled(2, quantity<Dimension>("pop")),
      },
    ]),
    relations: [
      // Each stance lies right over its truck, so both keep to the flat deck.
      { type: "on", things: trucks.map(({ stance }) => ({ site: stance })), of: "deck" },
      { type: "on", things: [{ site: "tailStance" }], of: "tail-kick" },
      // No wheel bites the deck, however far the deck leans over its truck.
      {
        type: "apart",
        things: wheels.map(({ end, side }) => `wheel-${end}-${side}`),
        from: ["deck", "nose-kick", "tail-kick"],
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
