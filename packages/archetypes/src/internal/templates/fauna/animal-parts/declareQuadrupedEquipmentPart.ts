import type { IAutoMoviePartAssembly, IAutoMoviePartRef } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { BY_VOLUME } from "../part-templates/mechanism/BY_VOLUME";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { declareOpenHook } from "../tack-parts/declareOpenHook";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/** A yoke and a pack frame, each with its own mass and hooks. The pads face outwards. */
export function declareQuadrupedEquipmentPart(
  input: AutoMovieArchetypeQuadrupedEquipment.IPartParams = {},
): IAutoMoviePartAssembly {
  const wood = { material: input.material ?? "wood", color: "#7a5230", ...BY_VOLUME };
  const mounts: Record<string, IStandingBodies.IMount> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const pack = input.pack ?? (input.yoke === undefined
    ? { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 }
    : undefined);
  if (input.yoke !== undefined) {
    const { width, radius, hookOpening: opening = radius, massKg = 4 } = input.yoke;
    const bar = MEASURE.times(0.25, radius);
    const hitch = declareOpenHook(
      "hitch",
      { radius: bar, opening, depth: MEASURE.times(2, radius) },
      [0, 0, 0],
      [0, 0, MEASURE.plus(radius, MEASURE.plus(MEASURE.times(0.5, opening), MEASURE.times(2, bar)))],
    );
    mounts.yoke = {
      body: "carrier",
      // When both are present, the back of the beam meets the front of the side pads.
      at: [0, 0, pack === undefined ? 0 : MEASURE.plus(MEASURE.times(0.5, pack.length), radius)],
      part: declareStandingBodies({
        base: "yoke",
        totalKg: massKg,
        bodies: {
          yoke: {
            solids: {
              beam: {
                ...wood,
                shape: roundRod(width, radius),
                at: [MEASURE.times(-0.5, width), 0, 0],
                turn: PART_FRAMES.Y_TO_POS_X,
                drawing: dressOf(TACK_DRESSES.worn, "yoke-beam"),
              },
              ...hitch.solids,
            },
            sites: { hitch: { at: hitch.face, holds: {}, surface: { type: "point" } } },
          },
        },
      }),
    };
    sites.hitch = AutoMovieArchetypePart.ref("yoke", "hitch");
  }

  if (pack !== undefined) {
    const { length, width, thickness, halfSpan } = pack;
    const side = MEASURE.plus(halfSpan, MEASURE.times(0.5, thickness));
    const rail = MEASURE.times(0.25, thickness);
    const high = MEASURE.plus(MEASURE.times(0.5, width), rail);
    const ends = [MEASURE.times(-0.5, length), MEASURE.times(0.5, length)] as const;
    const solids: Record<string, IStandingBodies.Solid> = {};
    const loads: Record<string, IStandingBodies.ISite> = {};
    const frame = (from: IStandingBodies.Point, to: IStandingBodies.Point): IStandingBodies.Solid =>
      ({ ...wood, ...strutBetween(from, to, rail) });
    for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
      const x = MEASURE.times(sign, side);
      const outside = MEASURE.times(sign, MEASURE.plus(halfSpan, thickness));
      const turn = sign === 1 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X;
      solids[`${name}Pad`] = {
        ...wood,
        shape: { type: "box", width: length, height: thickness, depth: width },
        at: [x, 0, 0],
        turn,
        drawing: APPARATUS_DRESSES.matY,
      };
      solids[`${name}Rail`] = frame([x, high, ends[0]], [x, high, ends[1]]);
      const hook = declareOpenHook(
        `${name}Hook`,
        { radius: rail, opening: MEASURE.times(0.2, width), depth: MEASURE.times(2, thickness) },
        [x, high, 0],
        [MEASURE.plus(outside, MEASURE.times(sign, rail)), high, 0],
      );
      Object.assign(solids, hook.solids);
      const load = `${name}Load`;
      loads[load] = {
        at: [outside, 0, 0],
        turn,
        holds: {},
        surface: { type: "rectangle", width: length, depth: width },
      };
      sites[load] = AutoMovieArchetypePart.ref("pack", load);
    }
    for (const [name, z] of [["back", ends[0]], ["front", ends[1]]] as const)
      solids[`${name}Crossbar`] = frame([MEASURE.times(-1, side), high, z], [side, high, z]);
    mounts.pack = {
      body: "carrier",
      part: declareStandingBodies({
        base: "frame",
        totalKg: pack.massKg ?? 6,
        bodies: { frame: { solids, sites: loads } },
      }),
    };
  }
  return declareStandingBodies({
    base: "carrier",
    bodies: { carrier: {} },
    mounts,
    exports: { ports: sites, sites },
    ...(pack === undefined ? {} : { rig: { symmetries: [declareMirrorSymmetry([["leftLoad", "rightLoad"]])] } }),
  });
}
