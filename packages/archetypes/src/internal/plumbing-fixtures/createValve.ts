import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { VALVE_COLORS } from "./VALVE_COLORS";
import { VALVE_MODELS } from "./VALVE_MODELS";
import { VALVE_UNITS } from "./VALVE_UNITS";

type Dimension = AutoMovieArchetypeValve.Dimension;

/** The two ends of the pipe and of the body, the gate's slot between them. */
const ENDS = [
  { pipe: "pipe", body: "body", sign: -1 },
  { pipe: "pipeFar", body: "bodyFar", sign: 1 },
] as const;

/**
 * A round body on a pipe, whose handwheel raises a gate out of the bore into the
 * hollow bonnet, through a slot of the gate's own thickness.
 */
export function createValve(
  params: AutoMovieArchetypeValve.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeValve.Affordance, Dimension> {
  const {
    location,
    id,
    model,
    source,
    spokes: count = 4,
    colors: stated,
    ...fixed
  } = params;
  const colors = { ...VALVE_COLORS, ...stated };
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
  const wall = quantity<Dimension>("pipeWall");
  const bonnet = scaled(0.5, quantity<Dimension>("bonnetDiameter"));
  const bonnetHeight = quantity<Dimension>("bonnetHeight");
  /** One of the two lengths a slot of the gate's thickness leaves of a tube. */
  const half = (length: typeof gate) => scaled(0.5, difference(length, gate));
  /** The middle of such a length along the pipe. */
  const beside = (length: typeof gate, sign: 1 | -1) =>
    scaled(0.25 * sign, sum(length, gate));
  const hub = {
    part: "stem",
    align: { y: "max" },
    axes: "model",
    turn: {},
  } as const;
  const spokes = Array.from({ length: count }, (_, index) => index).map(
    (index) =>
      ({
        id: `spoke-${index}`,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("spokeDiameter")),
          from: {
            ...hub,
            turn: { y: (360 * index) / count },
            reach: { x: stem },
          },
          to: {
            ...hub,
            turn: { y: (360 * index) / count },
            reach: { x: difference(radius, rim) },
          },
        },
        color: colors.wheel,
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
      // Each row divides one width, length or height of the valve among its parts.
      constraints: [
        {
          terms: { wheel: 1, stemDiameter: -1, rimDiameter: -2 },
          minimum: 0,
          reason: "The rim surrounds the stem.",
        },

        {
          terms: { pipeLength: 1, gateThickness: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The pipe stands on both sides of the gate.",
        },
        {
          terms: { bodyDiameter: 1, bore: -1, pipeWall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The body closes round the pipe.",
        },
        {
          terms: { bodyLength: 1, bonnetDiameter: -1 },
          minimum: 0,
          reason: "The bonnet stands on the body.",
        },
        {
          terms: { bonnetDiameter: 1, pipeWall: -2, bore: -1 },
          minimum: 0,
          reason: "The gate rises into the bonnet.",
        },
        {
          terms: { bodyLength: 1, gateThickness: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The body stands on both sides of the gate.",
        },
        {
          // The raised gate keeps clear of the top by the relation below.
          terms: { bonnetHeight: 1, pipeWall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The bonnet is hollow under its dished top.",
        },
      ],
    },
    relations: [
      { type: "on", things: ["stem"], of: "bonnet" },
      {
        type: "apart",
        things: ["rim", ...spokes.map((spoke) => spoke.id)],
        from: ["bonnet"],
      },
      {
        type: "apart",
        things: ["gate"],
        from: [
          ...ENDS.flatMap((end) => [end.pipe, end.body]),
          "chamber",
          "bonnet",
        ],
      },
    ],
    parts: [
      ...ENDS.flatMap(
        (end) =>
          [
            {
              id: end.pipe,
              color: colors.body,
              surface: "steel",
              shape: {
                type: "tube",
                segments: 32,
                stations: [
                  { y: scaled(-0.5, half(pipeLength)), inner, outer },
                  { y: scaled(0.5, half(pipeLength)), inner, outer },
                ],
              },
            },
            {
              id: end.body,
              color: colors.body,
              surface: "steel",
              shape: {
                type: "tube",
                segments: 32,
                stations: [
                  { y: scaled(-0.5, half(bodyLength)), inner: outer, outer: body },
                  { y: scaled(0.5, half(bodyLength)), inner: outer, outer: body },
                ],
              },
            },
          ] as const,
      ),
      {
        // The body round the gate: closed below, open into the bonnet.
        id: "chamber",
        color: colors.body,
        surface: "steel",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, body), y: outer },
            {
              center: { x: 0, y: 0 },
              radii: { x: body, y: body },
              from: 180,
              to: 360,
            },
            { x: body, y: outer },
          ],
          wall: { thickness: difference(body, outer), open: true },
          depth: gate,
        },
      },
      {
        // From the pipe's top, inside the body, to the stem.
        id: "bonnet",
        color: colors.body,
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: bonnet, inner: difference(bonnet, wall) },
            {
              y: difference(bonnetHeight, scaled(2, wall)),
              outer: bonnet,
              inner: difference(bonnet, wall),
            },
            { y: difference(bonnetHeight, wall), outer: bonnet, inner: 0 },
            { y: bonnetHeight, outer: bonnet, inner: 0 },
          ],
        },
      },
      {
        // A disc across the bore.
        id: "gate",
        color: colors.stem,
        shape: { type: "cylinder", radius: inner, height: gate },
      },
      {
        id: "stem",
        color: colors.stem,
        shape: {
          type: "strut",
          radius: stem,
          from: { part: "bonnet", align: { y: "max" } },
          to: {
            part: null,
            offset: { y: sum(body, quantity<Dimension>("height")) },
          },
        },
      },
      {
        id: "rim",
        color: colors.wheel,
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
      ...ENDS.flatMap(
        (end) =>
          [
            {
              parent: {
                part: null,
                offset: { x: beside(pipeLength, end.sign), y: body },
                turn: { z: -90 },
              },
              child: { part: end.pipe },
            },
            {
              parent: {
                part: null,
                offset: { x: beside(bodyLength, end.sign), y: body },
                turn: { z: -90 },
              },
              child: { part: end.body },
            },
          ] as const,
      ),
      {
        parent: { part: null, offset: { y: body }, turn: { y: 90 } },
        child: { part: "chamber" },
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
    fits: [
      // The bonnet stands inside the body's upper wall from the pipe's top.
      {
        parts: ["bonnet", "body", "bodyFar", "chamber"],
        depth: scaled(0.5, {
          operator: "max",
          left: difference(body, outer),
          right: wall,
        }),
      },
      // The spokes' flat ends meet the round stem and torus rim.
      {
        parts: ["rim", "stem", ...spokes.map((spoke) => spoke.id)],
        depth: scaled(0.5, quantity<Dimension>("spokeDiameter")),
      },
    ],
    joints: touching([
      {
        id: "wheel",
        kind: "hinge",
        label: "wheel",
        at: hub,
        radius,
        aperture: rim,
        carries: ["rim", ...spokes.map((spoke) => spoke.id)],
        // As many turns as the screw needs to raise the gate by the bore.
        travel: scaled(360, { operator: "/", left: bore, right: lead }),
        // Closed at rest, it opens one way only.
        reverse: 0,
      },
      {
        id: "gate",
        kind: "slider",
        at: {
          part: null,
          offset: { y: body },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["gate"],
        rides: null,
      },
    ]),
    rig: {
      couplings: [geared<Dimension>("gate", "wheel", { operator: "/", left: lead, right: 360 })],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
