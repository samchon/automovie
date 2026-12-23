import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { VALVE_MODELS } from "./VALVE_MODELS";
import { VALVE_UNITS } from "./VALVE_UNITS";

type Dimension = AutoMovieArchetypeValve.Dimension;

const IRON: string = "#4d5357";
const RED: string = "#c8102e";

/** A round body on a pipe, whose handwheel raises a gate out of the bore. */
export function createValve(
  params: AutoMovieArchetypeValve.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeValve.Affordance, Dimension> {
  const { location, id, model, source, ...fixed } = params;
  const pipeLength = quantity<Dimension>("pipeLength");
  const stem = scaled(0.5, quantity<Dimension>("stemDiameter"));
  const rim = quantity<Dimension>("rimDiameter");
  const inner = scaled(0.5, quantity<Dimension>("bore"));
  const outer = sum(inner, quantity<Dimension>("pipeWall"));
  const radius = scaled(0.5, quantity<Dimension>("wheel"));
  const bore = quantity<Dimension>("bore");
  const body = scaled(0.5, quantity<Dimension>("bodyDiameter"));
  const bodyLength = quantity<Dimension>("bodyLength");
  const lead = quantity<Dimension>("stemLead");
  const gate = quantity<Dimension>("gateThickness");
  const hub = {
    part: "stem",
    align: { y: "max" },
    axes: "model",
    turn: {},
  } as const;
  const spokes = [0, 90, 180, 270].map(
    (y) =>
      ({
        id: `spoke-${y}`,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("spokeDiameter")),
          from: { ...hub, turn: { y }, reach: { x: stem } },
          to: { ...hub, turn: { y }, reach: { x: difference(radius, rim) } },
        },
        color: RED,
      }) as const,
  );
  return {
    id: id ?? "valve",
    type: "model",
    location,
    name: "gate valve",
    draw: {
      family: "valve",
      units: VALVE_UNITS,
      seed,
      fixed,
      limits: {
        pipeLength: authoredLimit("m", "The pipe has a length."),
        pipeWall: authoredLimit("m", "The pipe has a wall."),
        bodyDiameter: authoredLimit("m", "The valve's body has a diameter."),
        bodyLength: authoredLimit("m", "The valve's body has a length."),
        gateThickness: authoredLimit("m", "The gate has a thickness."),
        stemLead: authoredLimit("m", "A turn of the stem raises the gate."),
        bonnetDiameter: authoredLimit("m", "The bonnet has a diameter."),
        bonnetHeight: authoredLimit("m", "The bonnet rises over the pipe."),
        stemDiameter: authoredLimit("m", "The stem has a diameter."),
        rimDiameter: authoredLimit("m", "The wheel's rim has a diameter."),
        spokeDiameter: authoredLimit("m", "The spokes have a diameter."),
        mass: authoredLimit("kg", "The valve on its pipe has a mass."),
      },
      choices: {
        source: specimenChoice<Dimension>(source, {}, VALVE_UNITS, undefined, {
          fixes: ["bore", "height", "wheel"],
          choices: {
            model: {
              value: model,
              options: {
                "4in": { figures: VALVE_MODELS["4in"] },
                "6in": { figures: VALVE_MODELS["6in"] },
              },
            },
          },
        }),
      },
      // @todo Waits for geometry's relation between named parts and sites of a
      // model: keep apart, lie inside, rest on. Then that relation replaces
      // these rows.
      constraints: [
        {
          terms: {
            height: 1,
            bore: -0.5,
            pipeWall: -1,
            bonnetHeight: -1,
            rimDiameter: -0.5,
          },
          minimum: 0,
          reason: "The wheel clears the bonnet.",
        },
        {
          terms: { wheel: 1, stemDiameter: -1, rimDiameter: -2 },
          minimum: 0,
          reason: "The rim surrounds the stem.",
        },
        {
          terms: { bonnetDiameter: 1, stemDiameter: -1 },
          minimum: 0,
          reason: "The stem leaves the bonnet's top.",
        },
        {
          terms: { pipeLength: 1, bodyLength: -1 },
          minimum: 0,
          reason: "The pipe runs out of the valve on both sides.",
        },
        {
          terms: { bodyDiameter: 1, bore: -1, pipeWall: -2 },
          minimum: 0.001,
          reason: "The body closes round the pipe.",
        },
        {
          terms: { bodyLength: 1, bonnetDiameter: -1 },
          minimum: 0,
          reason: "The bonnet stands on the body.",
        },
        {
          terms: { bonnetDiameter: 1, gateThickness: -1 },
          minimum: 0,
          reason: "The gate rises into the bonnet.",
        },
        {
          terms: { bonnetHeight: 1, pipeWall: 1, bore: -1 },
          minimum: 0,
          reason: "The raised gate stays under the bonnet's top.",
        },
      ],
    },
    parts: [
      {
        id: "pipe",
        color: IRON,
        surface: "steel",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: scaled(-0.5, pipeLength), inner, outer },
            { y: scaled(0.5, pipeLength), inner, outer },
          ],
        },
      },
      {
        id: "body",
        color: IRON,
        surface: "steel",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: scaled(-0.5, bodyLength), inner: outer, outer: body },
            { y: scaled(0.5, bodyLength), inner: outer, outer: body },
          ],
        },
      },
      {
        // From the pipe's top, inside the body, to the stem.
        id: "bonnet",
        color: IRON,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("bonnetDiameter")),
          height: quantity<Dimension>("bonnetHeight"),
        },
      },
      {
        // A disc across the bore. The slot it slides through is not cut.
        id: "gate",
        color: "#b9bec4",
        shape: { type: "cylinder", radius: inner, height: gate },
      },
      {
        id: "stem",
        color: "#b9bec4",
        shape: {
          type: "strut",
          radius: stem,
          from: { part: "bonnet", align: { y: "max" } },
          to: {
            part: "pipe",
            axes: "model",
            offset: { y: quantity<Dimension>("height") },
          },
        },
      },
      {
        id: "rim",
        color: RED,
        shape: {
          type: "torus",
          radius: difference(radius, scaled(0.5, rim)),
          tube: scaled(0.5, rim),
          sides: 12,
          segments: 32,
        },
      },
      ...spokes,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: body }, turn: { z: -90 } },
        child: { part: "pipe" },
      },
      {
        parent: { part: null, offset: { y: body }, turn: { z: -90 } },
        child: { part: "body" },
      },
      {
        parent: { part: null, offset: { y: body }, turn: { z: -90 } },
        child: { part: "gate", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { y: sum(body, outer) } },
        child: { part: "bonnet", align: { y: "min" } },
      },
      { parent: hub, child: { part: "rim" } },
    ],
    joints: [
      {
        id: "wheel",
        kind: "wheel",
        at: hub,
        grip: "power",
        radius,
        carries: ["rim", ...spokes.map((spoke) => spoke.id)],
        // As many turns as the screw needs to raise the gate by the bore.
        travel: scaled(360, { operator: "/", left: bore, right: lead }),
      },
      {
        id: "gate",
        kind: "slider",
        at: {
          part: null,
          offset: { y: body },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        follows: {
          type: "ratio",
          id: "wheel",
          ratio: { operator: "/", left: lead, right: 360 },
        },
        carries: ["gate"],
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
