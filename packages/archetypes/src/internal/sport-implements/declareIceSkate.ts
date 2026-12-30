import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

type Dimension = AutoMovieArchetypeIceSkate.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

/** The runner's stations along its half length, from the heel to the toe. */
const STATIONS: readonly number[] = [-1, -0.5, 0, 0.5, 1];

/**
 * A boot on two holders over one rockered, hollow-ground runner, the toe toward
 * +Z. The boot is a sole, a wall round the foot, a toe cap and an ankle shell
 * that leans forward. The four are flat outlines laid down, so their own +Y is
 * the model's +Z and their own +Z points at the ice. All rounds of the heel are
 * one arc, on which the shell stands flush.
 */
export function declareIceSkate(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeIceSkate.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.iceSkate, ...params.colors };
  const foot = quantity<Dimension>("foot");
  const width = quantity<Dimension>("width");
  const wall = quantity<Dimension>("wall");
  const toe = quantity<Dimension>("toe");
  const blade = quantity<Dimension>("blade");
  const steel = quantity<Dimension>("steel");
  const thickness = quantity<Dimension>("thickness");
  const grind = quantity<Dimension>("grind");
  const spacing = quantity<Dimension>("holderSpacing");
  // The edge's height over the ice along the rocker.
  const edge = (station: number): Bind<number> =>
    scaled(scaled<Dimension>(station, station), quantity<Dimension>("rise"));
  const along = (station: number): Bind<number> =>
    scaled(scaled<Dimension>(station, 0.5), blade);
  const half = (side: 1 | -1): Bind<number> => scaled(scaled<Dimension>(side, 0.5), thickness);
  const ankle = scaled(0.5, quantity<Dimension>("cuffWidth"));
  const back = scaled(-0.5, foot);
  const heelArc = {
    center: { x: 0, y: sum(back, ankle) },
    radii: { x: ankle, y: ankle },
    from: 180,
    to: 360,
  };
  const toeArc = {
    center: { x: 0, y: difference(scaled(0.5, foot), toe) },
    radii: { x: scaled(0.5, width), y: toe },
    from: 0,
    to: 180,
  };
  const shinArc = {
    center: {
      x: 0,
      y: sum(back, difference(quantity<Dimension>("cuffLength"), ankle)),
    },
    radii: { x: ankle, y: ankle },
    from: 0,
    to: 180,
  };
  const holders = [
    { name: "holder-front", side: 1 },
    { name: "holder-rear", side: -1 },
  ] as const;
  const edges = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "iceSkate",
    name: "hockey skate",
    draw,
    parts: [
      {
        id: "boot",
        color: colors.boot,
        shape: {
          type: "extrusion",
          outer: [heelArc, toeArc],
          depth: quantity<Dimension>("sole"),
        },
      },
      {
        id: "quarter",
        color: colors.boot,
        shape: {
          type: "extrusion",
          outer: [heelArc, toeArc],
          wall: { thickness: wall },
          depth: quantity<Dimension>("quarter"),
        },
      },
      {
        id: "toe-cap",
        color: colors.toeCap,
        shape: { type: "extrusion", outer: [toeArc], depth: wall },
      },
      {
        id: "ankle-shell",
        color: colors.ankleShell,
        shape: {
          type: "extrusion",
          outer: [heelArc, shinArc],
          wall: { thickness: wall },
          depth: quantity<Dimension>("collar"),
        },
      },
      {
        id: "runner",
        color: colors.runner,
        shape: {
          type: "loft",
          outer: STATIONS.map((
            station,
          ): Bind<readonly IAutoMovieModelPoint[]> => {
            const z = along(station);
            const y = sum(edge(station), grind);
            return [
              { x: half(-1), y, z },
              { x: half(1), y, z },
              { x: half(1), y: steel, z },
              { x: half(-1), y: steel, z },
            ];
          }),
        },
      },
      // What the grindstone leaves on each side of the hollow.
      ...edges.map(({ name, side }) => ({
        id: `edge-${name}`,
        color: colors.edges,
        shape: {
          type: "loft" as const,
          outer: STATIONS.map((
            station,
          ): Bind<readonly IAutoMovieModelPoint[]> => {
            const z = along(station);
            const y = sum(edge(station), grind);
            return [
              { x: half(side), y: edge(station), z },
              { x: half(side), y, z },
              { x: 0, y, z },
            ];
          }),
        },
      })),
      ...holders.map(({ name }) => ({
        id: name,
        color: colors.holders,
        shape: {
          type: "box" as const,
          width: quantity<Dimension>("holderWidth"),
          height: quantity<Dimension>("holder"),
          depth: quantity<Dimension>("holderLength"),
        },
      })),
    ],
    connections: [
      ...holders.map(({ name, side }) => ({
        parent: {
          part: "runner",
          align: { y: "max" as const },
          offset: { z: scaled(scaled<Dimension>(side, 0.5), spacing) },
        },
        child: { part: name, align: { y: "min" as const } },
      })),
      {
        parent: {
          part: "holder-front",
          align: { y: "max" },
          offset: { z: scaled(-0.5, spacing) },
          turn: { x: 90 },
        },
        child: { part: "boot", align: { z: "max" } },
      },
      {
        parent: { part: "boot", align: { z: "min" } },
        child: { part: "quarter", align: { z: "max" } },
      },
      ...["toe-cap", "ankle-shell"].map((part) => ({
        parent: { part: "quarter", align: { z: "min" as const } },
        child: { part, align: { z: "max" as const } },
      })),
    ],
    bends: [
      {
        id: "ankleFlex",
        part: "ankle-shell",
        about: { x: 1, y: 0, z: 0 },
        turn: quantity<Dimension>("flex"),
        longest: scaled(0.125, quantity<Dimension>("collar")),
        halvings: 3,
        held: "last",
        by: {
          coordinate: { of: "ankle" },
          full: quantity<Dimension>("flex"),
        },
      },
    ],
    joints: [
      // The ankle joint drives the bending collar so the shell leans forward while its heel stays seated.
      {
        id: "ankle",
        kind: "hinge",
        at: {
          part: "ankle-shell",
          align: { y: "max", z: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("flex"),
        carries: [],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "boot",
        at: {
          part: "boot",
          align: { y: { share: 1 / 4 }, z: "min" },
          axes: "model",
          turn: {},
        },
      },
      { id: "blade", at: { part: "runner" } },
      ...edges.map(({ name, side }) => ({
        id: `${name}Edge` as const,
        at: { part: "runner", offset: { x: half(side) } },
      })),
    ]),
    relations: [
      {
        type: "apart",
        things: ["toe-cap"],
        from: ["ankle-shell"],
        poses: [[], [{ joint: "ankle", at: [quantity<Dimension>("flex")] }]],
      },
      { type: "apart", things: ["holder-front"], from: ["holder-rear"] },
      { type: "on", things: ["holder-front", "holder-rear"], of: "boot" },
      {
        type: "on",
        things: ["ankle-shell"],
        of: "quarter",
        poses: [[], [{ joint: "ankle", at: [quantity<Dimension>("flex")] }]],
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
