import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { cordOf } from "../yielding-parts/cordOf";
import { HOSE_LINE_COLORS } from "./HOSE_LINE_COLORS";
import { HOSE_LINE_SIZE } from "./HOSE_LINE_SIZE";

type Dimension = AutoMovieArchetypeHoseLine.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Lays a part built up its `+Y` along the model's `+Z`. */
const LENGTHWISE = { x: 90 } as const;

/**
 * A straight run of charged hose along `+Z` ending in a nozzle.
 *
 * The operator holds the nozzle's rear, clear behind the bail the free hand
 * hooks. The line bends just behind the nozzle: about the vertical and, riding
 * that, about the level across. The nozzle so aims while the run behind it, with
 * the backup's grip, keeps its place. Shut, the bail leans forward by half its
 * swing, and it opens over the top toward the operator.
 *
 * A hose whose matter was measured is limp from the coupling on, lies on what is
 * below it and needs no bend of its own. Without it the run is straight and turns at
 * one point behind the nozzle.
 */
export function createHoseLineArchetype(
  params: AutoMovieArchetypeHoseLine.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHoseLine.Affordance,
  Dimension
> {
  const colors = { ...HOSE_LINE_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const outer = quantity<Dimension>("outer");
  const nozzle = quantity<Dimension>("nozzle");
  const nozzleDiameter = quantity<Dimension>("nozzleDiameter");
  const hold = quantity<Dimension>("hold");
  const thickness = quantity<Dimension>("bailThickness");
  const bailWidth = quantity<Dimension>("bailWidth");
  const flex = quantity<Dimension>("flex");
  const radius: Bind = scaled(0.5, outer);
  const bore: Bind = scaled(0.5, quantity<Dimension>("bore"));
  const start: Bind = difference(length, nozzle);
  const turn: Bind = difference(start, quantity<Dimension>("coupling"));
  const bend = { part: null, offset: { z: turn } } as const;
  const hinge: Bind = difference(length, quantity<Dimension>("bailSetback"));
  const level = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const arms = [
    { id: "bailArm-right", side: -0.5, end: "min" },
    { id: "bailArm-left", side: 0.5, end: "max" },
  ] as const;
  const limp: boolean = params.matter !== undefined;
  const size = (reason: string) => authoredLimit<Dimension>("m", reason);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hose",
    name: "hose line",
    draw: {
      family: "hoseLine",
      units: {
        bore: "m",
        outer: "m",
        length: "m",
        nozzle: "m",
        nozzleDiameter: "m",
        outlet: "m",
        coupling: "m",
        hold: "m",
        spacing: "m",
        backup: "m",
        bailWidth: "m",
        bailReach: "m",
        bailSetback: "m",
        bailThickness: "m",
        bail: "degrees",
        flex: "degrees",
        mass: "kg",
      },
      fixed: { ...HOSE_LINE_SIZE, ...params.fixed },
      limits: {
        bore: size("The hose has a bore."),
        outer: { ...size("The hose has a wall round its bore."), minimum: "bore" },
        length: size("The line has a length."),
        nozzle: size("The nozzle has a length."),
        nozzleDiameter: {
          ...size("The nozzle has a wall round its bore."),
          minimum: "bore",
        },
        outlet: {
          ...size("The nozzle has a wall round its outlet."),
          maximum: "nozzleDiameter",
          open: "both",
        },
        coupling: size("The coupling has a length."),
        hold: size("The operator holds a length of the nozzle."),
        spacing: size("The backup holds the hose behind the nozzle."),
        backup: size("The backup holds a length of the hose."),
        bailWidth: { ...size("The bail straddles the nozzle."), minimum: "nozzleDiameter" },
        bailReach: size("The bail's bar stands off its hinge."),
        bailSetback: size("The bail's hinge lies behind the tip."),
        bailThickness: size("The bail has a thickness."),
        bail: {
          ...authoredLimit("degrees", "The bail swings over the nozzle's top."),
          maximum: 180,
          open: "both",
        },
        flex: {
          ...authoredLimit("degrees", "The line bends to either side."),
          maximum: 180,
          open: "both",
        },
        mass: authoredLimit("kg", "The charged line has a mass."),
      },
      constraints: [
        {
          // The nozzle's length is the hold, the run up to the hinge and its setback.
          terms: { nozzle: 1, hold: -1, bailSetback: -1 },
          minimum: 0,
          reason: "The operator's hand ends behind the bail's hinge.",
        },
        {
          // The length is the tail, half the backup's hold, the spacing and the nozzle.
          terms: { length: 1, nozzle: -1, spacing: -1, backup: -0.5 },
          minimum: 0,
          reason: "The backup's hands are on the hose.",
        },
        {
          terms: { spacing: 1, coupling: -1, backup: -0.5 },
          minimum: 0,
          reason: "The backup's hands are behind the coupling.",
        },
      ],
    },
    parts: [
      ...(limp
        ? [
            {
              id: "hose",
              shape: {
                type: "strut",
                radius,
                from: { part: null },
                to: bend,
              },
              color: colors.hose,
              ...cordOf(params.matter, ["coupling"]),
            } as const,
          ]
        : [
            roundPart<Dimension>("hose", radius, turn, colors.hose, bore),
            {
              id: "knuckle",
              shape: { type: "sphere", radius },
              color: colors.hose,
            } as const,
          ]),
      roundPart("lead", radius, quantity<Dimension>("coupling"), colors.fittings, bore),
      {
        // The bore narrows to the outlet through the nozzle.
        id: "nozzle",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, nozzleDiameter), inner: bore },
            {
              y: nozzle,
              outer: scaled(0.5, nozzleDiameter),
              inner: scaled(0.5, quantity<Dimension>("outlet")),
            },
          ],
        },
        color: colors.nozzle,
      },
      {
        id: "bailAxle",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          from: { part: null, offset: { x: scaled(-0.5, bailWidth), z: hinge } },
          to: { part: null, offset: { x: scaled(0.5, bailWidth), z: hinge } },
        },
        color: colors.fittings,
      },
      ...arms.map(
        ({ id, side, end }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius: scaled(0.5, thickness),
              from: { part: null, offset: { x: scaled(side, bailWidth), z: hinge } },
              to: { part: "bailBar", align: { x: end } },
            },
            color: colors.fittings,
          }) as const,
      ),
      {
        id: "bailBar",
        shape: { type: "box", width: bailWidth, height: thickness, depth: thickness },
        color: colors.fittings,
      },
    ],
    connections: [
      ...(limp
        ? []
        : [
            placeAt<Dimension>("hose", {}, undefined, LENGTHWISE),
            { parent: bend, child: { part: "knuckle" } } as const,
          ]),
      placeAt("lead", { z: turn }, undefined, LENGTHWISE),
      placeAt("nozzle", { z: start }, undefined, LENGTHWISE),
      {
        // Shut: leaning forward by half the swing.
        parent: {
          part: null,
          offset: { z: hinge },
          turn: { x: scaled(0.5, quantity<Dimension>("bail")) },
        },
        child: {
          part: "bailBar",
          offset: { y: scaled(-1, quantity<Dimension>("bailReach")) },
        },
      },
    ],
    // Checked with the bail shut and swung fully back.
    relations: [{ type: "apart", things: ["bailBar"], from: ["nozzle"] }],
    fits: [
      ...(limp ? [] : [{ parts: ["knuckle", "hose", "lead"], depth: radius }]),
      {
        parts: ["bailAxle", "nozzle", "bailArm-left", "bailArm-right"],
        depth: scaled(0.5, thickness),
      },
      {
        parts: ["bailBar", "bailArm-left", "bailArm-right"],
        depth: scaled(0.5, thickness),
      },
    ],
    joints: [
      ...(limp
        ? []
        : [
            {
              id: "flex",
              kind: "hinge",
              at: bend,
              travel: flex,
              reverse: flex,
              carries: ["knuckle"],
            } as const,
            {
              id: "flexPitch",
              kind: "hinge",
              at: {
                ...bend,
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
              },
              travel: flex,
              reverse: flex,
              carries: ["hose"],
              rides: "flex",
            } as const,
          ]),
      {
        id: "bail",
        kind: "hinge",
        // Turning about `-X` takes the bar's top back toward the operator.
        at: {
          part: null,
          offset: { z: hinge },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("bail"),
        carries: ["bailBar", ...arms.map(({ id }) => id)],
      },
    ],
    sites: touching([
      {
        id: "nozzle",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: sum(start, scaled(0.5, hold)) },
          facing: level,
        },
        aperture: nozzleDiameter,
        length: hold,
      },
      {
        id: "bailTip",
        symmetry: "none",
        at: { part: "bailBar" },
        aperture: thickness,
        length: bailWidth,
      },
      {
        id: "run",
        symmetry: "round",
        at: { part: "hose", align: { y: "center" }, axes: "model", facing: level },
        aperture: outer,
        length: turn,
      },
      {
        id: "backup",
        symmetry: "round",
        at: {
          part: "hose",
          align: { y: "min" },
          axes: "model",
          offset: { z: difference(start, quantity<Dimension>("spacing")) },
          facing: level,
        },
        aperture: outer,
        length: quantity<Dimension>("backup"),
      },
      {
        id: "coupling",
        at: {
          part: "lead",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "tip",
        at: {
          part: null,
          offset: { z: length },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "rubber" },
  };
}
