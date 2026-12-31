import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { ICE_SKATE_REFERENCE } from "../sport-implements/ICE_SKATE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

const STATIONS: readonly number[] = [-1, -0.5, 0, 0.5, 1];

/**
 * One hockey skate standing on its rockered hollow-ground runner with the toe toward `+Z`,
 * carrying two blade holders, sole, quarter, toe cap, and forward-flexing `ankle` shell.
 */
export function declareIceSkatePart(
  input: AutoMovieArchetypeIceSkate.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    foot,
    blade,
    wall,
    quarter,
    cuffLength,
    cuffWidth,
    toe,
    flex,
    holderLength,
    holderWidth,
    holderSpacing,
    hollow,
    rocker,
    width = 0.1,
    sole = 0.045,
    collar = 0.115,
    holder = 0.029,
    steel = 0.015,
    thickness = 0.003,
    massKg = 0.7,
  } = { ...ICE_SKATE_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.iceSkate, ...input.colors };

  // Shallow circular sagitta: half-chord squared over twice radius.
  const grind: Measure = MEASURE.times(thickness, MEASURE.over(thickness, MEASURE.times(8, hollow)));
  const rise: Measure = MEASURE.times(blade, MEASURE.over(blade, MEASURE.times(8, rocker)));
  const edgeY = (st: number): Measure => MEASURE.times(MEASURE.times(st, st), rise);
  const alongZ = (st: number): Measure => MEASURE.times(MEASURE.times(0.5, st), blade);
  const halfT = (sign: 1 | -1): Measure => MEASURE.times(MEASURE.times(0.5, sign), thickness);

  const ankle: Measure = MEASURE.times(0.5, cuffWidth);
  const back: Measure = MEASURE.times(-0.5, foot);
  const heelArc = {
    center: { x: 0, y: MEASURE.plus(back, ankle) },
    radii: { x: ankle, y: ankle },
    from: 180,
    to: 360,
  };
  const toeArc = {
    center: { x: 0, y: MEASURE.less(MEASURE.times(0.5, foot), toe) },
    radii: { x: MEASURE.times(0.5, width), y: toe },
    from: 0,
    to: 180,
  };
  const shinArc = {
    center: { x: 0, y: MEASURE.plus(back, MEASURE.less(cuffLength, ankle)) },
    radii: { x: ankle, y: ankle },
    from: 0,
    to: 180,
  };

  const bootBottom: Measure = MEASURE.plus(steel, holder);
  const bootTop: Measure = MEASURE.plus(bootBottom, sole);
  const quarterTop: Measure = MEASURE.plus(bootTop, quarter);

  return declareStandingBodies({
    base: "skate",
    bodies: {
      skate: {
        solids: {
          runner: {
            material: "steel",
            color: colors.runner,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: STATIONS.map((st): Section => {
                const z: Measure = alongZ(st);
                const y: Measure = MEASURE.plus(edgeY(st), grind);
                return [
                  { x: halfT(-1), y, z },
                  { x: halfT(1), y, z },
                  { x: halfT(1), y: steel, z },
                  { x: halfT(-1), y: steel, z },
                ];
              }),
            },
          },
          edgeLeft: {
            material: "steel",
            color: colors.edges,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: STATIONS.map((st): Section => {
                const z: Measure = alongZ(st);
                const y: Measure = MEASURE.plus(edgeY(st), grind);
                return [
                  { x: halfT(1), y: edgeY(st), z },
                  { x: halfT(1), y, z },
                  { x: 0, y, z },
                ];
              }),
            },
          },
          edgeRight: {
            material: "steel",
            color: colors.edges,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: STATIONS.map((st): Section => {
                const z: Measure = alongZ(st);
                const y: Measure = MEASURE.plus(edgeY(st), grind);
                return [
                  { x: halfT(-1), y: edgeY(st), z },
                  { x: halfT(-1), y, z },
                  { x: 0, y, z },
                ];
              }),
            },
          },
          holderFront: {
            material: "plastic",
            color: colors.holders,
            weight: { type: "allocated" },
            shape: { type: "box", width: holderWidth, height: holder, depth: holderLength },
            at: [0, MEASURE.plus(steel, MEASURE.times(0.5, holder)), MEASURE.times(0.5, holderSpacing)],
            drawing: dressOf(SPORT_DRESSES.iceSkate, "holder-front"),
          },
          holderRear: {
            material: "plastic",
            color: colors.holders,
            weight: { type: "allocated" },
            shape: { type: "box", width: holderWidth, height: holder, depth: holderLength },
            at: [0, MEASURE.plus(steel, MEASURE.times(0.5, holder)), MEASURE.times(-0.5, holderSpacing)],
            drawing: dressOf(SPORT_DRESSES.iceSkate, "holder-rear"),
          },
          boot: {
            material: "composite",
            color: colors.boot,
            weight: { type: "allocated" },
            shape: { type: "extrusion", outer: [heelArc, toeArc], depth: sole },
            at: [0, MEASURE.plus(bootBottom, MEASURE.times(0.5, sole)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
            drawing: dressOf(SPORT_DRESSES.iceSkate, "boot"),
          },
          quarter: {
            material: "composite",
            color: colors.boot,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [heelArc, toeArc],
              wall: { thickness: wall },
              depth: quarter,
            },
            at: [0, MEASURE.plus(bootTop, MEASURE.times(0.5, quarter)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
          toeCap: {
            material: "plastic",
            color: colors.toeCap,
            weight: { type: "allocated" },
            shape: { type: "extrusion", outer: [toeArc], depth: wall },
            at: [0, MEASURE.plus(quarterTop, MEASURE.times(0.5, wall)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
        },
        sites: {
          boot: {
            at: [0, bootTop, MEASURE.times(-0.25, foot)],
            surface: { type: "point" },
          },
          blade: {
            at: [0, 0, 0],
            surface: { type: "point" },
          },
          leftEdge: {
            at: [halfT(1), 0, 0],
            surface: { type: "point" },
          },
          rightEdge: {
            at: [halfT(-1), 0, 0],
            surface: { type: "point" },
          },
        },
      },
      ankleShell: {
        solids: {
          ankleShell: {
            material: "composite",
            color: colors.ankleShell,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [heelArc, shinArc],
              wall: { thickness: wall },
              depth: collar,
            },
            at: [0, MEASURE.plus(quarterTop, MEASURE.times(0.5, collar)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
        },
      },
    },
    joints: {
      ankle: {
        type: "hinge",
        parent: "skate",
        child: "ankleShell",
        at: [0, quarterTop, MEASURE.plus(back, cuffLength)],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [0, flex],
      },
    },
    totalKg: massKg,
  });
}
