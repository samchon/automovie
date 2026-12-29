import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeValve as Valve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { builtCount } from "../authored-measures/builtCount";
import { quantity } from "../authored-measures/quantity";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { VALVE_COLORS } from "../plumbing-fixtures/VALVE_COLORS";
import { VALVE_MODELS } from "../plumbing-fixtures/VALVE_MODELS";
import { VALVE_UNITS } from "../plumbing-fixtures/VALVE_UNITS";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { geared } from "../rig-ties/geared";
import { dressOf } from "../sport-parts/dressOf";
import { roundSite } from "./roundSite";

type Dimension = Valve.Dimension | "wheelTurn";
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...VALVE_UNITS,
  wheelTurn: "degrees",
};

const ENDS = [
  { pipe: "pipe", body: "body", sign: -1 },
  { pipe: "pipeFar", body: "bodyFar", sign: 1 },
] as const;

/** Declare a flanged gate valve with its handwheel and geared rising gate as a reusable part. */
export function declareValvePart(
  params: Valve.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    model = "4in",
    source = "published",
    spokes = 4,
    colors: chosen,
    ...stated
  } = params;
  const count: number = builtCount(spokes, 1);
  const colors = { ...VALVE_COLORS, ...chosen };
  const defaults: Readonly<Partial<Record<Dimension, number>>> = {
    ...Valve.REFERENCE[model],
    ...(source === "published" ? VALVE_MODELS[model] : {}),
  };
  return declareDrawnPart<Dimension>(
    {
      family: "valve",
      units: UNITS,
      limits: {
        bore: authoredLimit("m", "The valve pipe has a bore."),
        height: authoredLimit("m", "The valve stands above the pipe axis."),
        wheel: authoredLimit("m", "The handwheel has a diameter."),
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
      laws: {
        wheelTurn: {
          operator: "*",
          left: 360,
          right: {
            operator: "/",
            left: quantity<Dimension>("bore"),
            right: quantity<Dimension>("stemLead"),
          },
        },
      },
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
          terms: { bonnetHeight: 1, pipeWall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The bonnet is hollow under its top.",
        },
      ],
    },
    sized<Dimension>(defaults, stated),
    ({
      bore,
      height,
      wheel,
      pipeLength,
      pipeWall,
      bodyDiameter,
      bodyLength,
      gateThickness,
      stemLead,
      bonnetDiameter,
      bonnetHeight,
      stemDiameter,
      rimDiameter,
      spokeDiameter,
      mass,
      wheelTurn,
    }) => {
      const inner: Measure = M.times(0.5, bore);
      const outer: Measure = M.plus(inner, pipeWall);
      const bodyRadius: Measure = M.times(0.5, bodyDiameter);
      const wheelRadius: Measure = M.times(0.5, wheel);
      const stemRadius: Measure = M.times(0.5, stemDiameter);
      const bonnetRadius: Measure = M.times(0.5, bonnetDiameter);
      const rimRadius: Measure = M.times(0.5, rimDiameter);
      const spokeRadius: Measure = M.times(0.5, spokeDiameter);
      const bonnetBaseY: Measure = M.plus(bodyRadius, outer);
      const bonnetTopY: Measure = M.plus(bonnetBaseY, bonnetHeight);
      const hubY: Measure = M.plus(bodyRadius, height);
      const halfSpan = (len: Measure): Measure => M.times(0.5, M.less(len, gateThickness));
      const startX = (len: Measure, sign: 1 | -1): Measure =>
        sign === 1
          ? M.times(0.5, gateThickness)
          : M.times(-0.5, len);
      const bodySolids: Record<string, IStandingBodies.Solid> = {};
      for (const end of ENDS) {
        bodySolids[end.pipe] = {
          shape: roundRod(halfSpan(pipeLength), outer, outer, inner),
          at: [startX(pipeLength, end.sign), bodyRadius, 0],
          turn: facing("+x"),
          material: "steel",
          color: colors.body,
          weight: { type: "allocated" },
        };
        bodySolids[end.body] = {
          shape: roundRod(halfSpan(bodyLength), bodyRadius, bodyRadius, outer),
          at: [startX(bodyLength, end.sign), bodyRadius, 0],
          turn: facing("+x"),
          material: "steel",
          color: colors.body,
          weight: { type: "allocated" },
        };
      }
      bodySolids.bonnet = {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: bonnetRadius, inner: M.less(bonnetRadius, pipeWall) },
            {
              y: M.less(bonnetHeight, M.times(2, pipeWall)),
              outer: bonnetRadius,
              inner: M.less(bonnetRadius, pipeWall),
            },
            { y: M.less(bonnetHeight, pipeWall), outer: bonnetRadius, inner: 0 },
            { y: bonnetHeight, outer: bonnetRadius, inner: 0 },
          ],
        },
        at: [0, bonnetBaseY, 0],
        material: "steel",
        color: colors.body,
        weight: { type: "allocated" },
        drawing: dressOf(FITTING_DETAILS.valve, "bonnet"),
      };
      bodySolids.stem = {
        shape: roundRod(M.less(hubY, bonnetTopY), stemRadius),
        at: [0, bonnetTopY, 0],
        material: "steel",
        color: colors.stem,
        weight: { type: "allocated" },
      };
      const spokeLength: Measure = M.less(M.less(wheelRadius, rimDiameter), stemRadius);
      const wheelSolids: Record<string, IStandingBodies.Solid> = {
        rim: {
          shape: {
            type: "torus",
            radius: M.less(wheelRadius, rimRadius),
            tube: rimRadius,
          },
          at: [0, hubY, 0],
          material: "steel",
          color: colors.wheel,
          weight: { type: "allocated" },
        },
      };
      for (let i: number = 0; i < count; ++i) {
        const angle: number = (360 * i) / count;
        const s: Measure = M.sine(angle);
        const c: Measure = M.cosine(angle);
        wheelSolids[`spoke-${i}`] = {
          shape: roundRod(spokeLength, spokeRadius),
          at: [M.times(stemRadius, c), hubY, M.times(stemRadius, s)],
          turn: [
            M.times(Math.SQRT1_2, s),
            0,
            M.times(-Math.SQRT1_2, c),
            Math.SQRT1_2,
          ],
          material: "steel",
          color: colors.wheel,
          weight: { type: "allocated" },
          drawing: dressOf(FITTING_DETAILS.valve, "spoke"),
        };
      }
      return declareStandingBodies({
        base: "body",
        counts: { spokes: { count: spokes, least: 1, reason: "A spoke holds the rim of the wheel." } },
        bodies: {
          body: { solids: bodySolids },
          wheel: {
            solids: wheelSolids,
            sites: {
              wheel: roundSite(wheelRadius, [0, hubY, 0], facing("+y"), rimDiameter),
            },
          },
          gate: {
            solids: {
              gate: {
                shape: roundRod(gateThickness, inner),
                at: [M.times(-0.5, gateThickness), bodyRadius, 0],
                turn: facing("+x"),
                material: "steel",
                color: colors.stem,
                weight: { type: "allocated" },
              },
            },
          },
        },
        joints: {
          wheel: {
            type: "hinge",
            parent: "body",
            child: "wheel",
            at: [0, hubY, 0],
            range: [0, wheelTurn],
          },
          gate: {
            type: "slide",
            parent: "body",
            child: "gate",
            at: [0, bodyRadius, 0],
            range: [0, bore],
            drive: "follower",
          },
        },
        rig: {
          couplings: [
            geared<string>("gate", "wheel", M.over(stemLead, 360)),
          ],
        },
        totalKg: mass,
      });
    },
  );
}
