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
import { HOSE_LINE_SIZE } from "./HOSE_LINE_SIZE";

type Dimension = AutoMovieArchetypeHoseLine.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const CANVAS: string = "#d8c9a3";
const METAL: string = "#b8b8b8";
const BODY: string = "#3d3d3d";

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
 * @todo Waits for the engine to bend a slender part. Then the hose curves along
 *   its whole run in place of turning at one point.
 */
export function createHoseLineArchetype(
  params: AutoMovieArchetypeHoseLine.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHoseLine.Affordance,
  Dimension
> {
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
      roundPart("hose", radius, turn, CANVAS, bore),
      {
        id: "knuckle",
        shape: { type: "sphere", radius },
        color: CANVAS,
      },
      roundPart("lead", radius, quantity<Dimension>("coupling"), METAL, bore),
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
        color: BODY,
      },
      {
        id: "bailAxle",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          from: { part: null, offset: { x: scaled(-0.5, bailWidth), z: hinge } },
          to: { part: null, offset: { x: scaled(0.5, bailWidth), z: hinge } },
        },
        color: METAL,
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
            color: METAL,
          }) as const,
      ),
      {
        id: "bailBar",
        shape: { type: "box", width: bailWidth, height: thickness, depth: thickness },
        color: METAL,
      },
    ],
    connections: [
      placeAt("hose", {}, undefined, LENGTHWISE),
      { parent: bend, child: { part: "knuckle" } },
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
    joints: [
      {
        id: "flex",
        kind: "wheel",
        at: bend,
        travel: flex,
        carries: ["knuckle"],
      },
      {
        id: "flexPitch",
        kind: "wheel",
        at: {
          ...bend,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: flex,
        carries: ["hose"],
        rides: "flex",
      },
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
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: sum(start, scaled(0.5, hold)) },
          facing: level,
        },
        grip: "power",
        aperture: nozzleDiameter,
        length: hold,
      },
      {
        id: "bailTip",
        kind: "handle",
        symmetry: "none",
        at: { part: "bailBar" },
        grip: "hook",
        aperture: thickness,
        length: bailWidth,
      },
      {
        id: "run",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { z: scaled(0.5, turn) }, facing: level },
        rides: "flexPitch",
        grip: "power",
        aperture: outer,
        length: turn,
      },
      {
        id: "backup",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: difference(start, quantity<Dimension>("spacing")) },
          facing: level,
        },
        rides: "flexPitch",
        grip: "power",
        aperture: outer,
        length: quantity<Dimension>("backup"),
      },
      {
        id: "tip",
        kind: "socket",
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
