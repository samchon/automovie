import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { builtCount } from "../authored-measures/builtCount";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { standingRow } from "../part-templates/standingRow";
import { statedCounts } from "../part-templates/statedCounts";
import { LARIAT_REFERENCE } from "../sport-implements/LARIAT_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/** What the hand gives way for each metre the hondo runs in: a circle's rope less that metre. */
const GIVEN: number = 2 * Math.PI - 1;

/**
 * A lariat laid open on the floor: loop centred over `base`, hondo at its `+Z` edge, spoke to
 * the swinging hand, and coiled tail beyond, with coupled `close` and `draw` slides.
 *
 * A refused count of `turns` leaves out the coils, and one of `lengths` every ring that it
 * divides. The compiler reports it, and the hondo and the spoke stand.
 */
export function declareLariatPart(
  input: AutoMovieArchetypeLariat.IPartParams = {},
): IAutoMoviePartAssembly {
  const diameter: Measure = input.diameter ?? 0.009525;
  const loop: Measure = input.loop ?? 1.2;
  const spoke: Measure = input.spoke ?? 0.9;
  const hondoLength: Measure = input.hondoLength ?? 0.06;
  const coilRadius: Measure = input.coilRadius ?? 0.18;
  const slack: Measure = input.slack ?? LARIAT_REFERENCE.slack;
  const holdLength: Measure = input.holdLength ?? LARIAT_REFERENCE.holdLength;
  const turns: number = input.turns ?? 5;
  const lengths: number = input.lengths ?? 16;
  const rounds: number = builtCount(lengths, 4);
  const coils: number = rounds === 0 ? 0 : builtCount(turns, 1);
  const massKg: Measure = input.massKg ?? 0.6;
  const colors = { ...SPORT_COLORS.lariat, ...input.colors };

  const radius: Measure = M.times(0.5, diameter);
  const loopRadius: Measure = M.times(0.5, loop);
  const hondoRadius: Measure = M.times(0.5, M.less(hondoLength, diameter));
  const closeTravel: Measure = M.times(0.5, M.less(loop, hondoLength));
  const handZ: Measure = M.plus(M.times(0.5, M.plus(loop, hondoLength)), spoke);
  const coilZ: Measure = M.plus(handZ, M.plus(slack, coilRadius));
  const hondoY: Measure = M.plus(hondoRadius, radius);

  const assembly = declareStandingBodies({
    base: "loop",
    bodies: {
      loop: rounds === 0 ? {} : {
        solids: {
          loop: {
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
            shape: { type: "torus", radius: loopRadius, tube: radius, segments: rounds },
            at: [0, diameter, 0],
            drawing: ROUND_DRESSES.ring,
          },
        },
        sites: {
          loop: {
            at: [0, diameter, 0],
            surface: { type: "round", radius: loopRadius },
          },
        },
      },
      hondo: {
        solids: {
          hondo: {
            material: "fabric",
            color: colors.hondo,
            weight: { type: "allocated" },
            shape: { type: "torus", radius: hondoRadius, tube: radius },
            at: [0, hondoY, M.plus(loopRadius, M.times(0.5, hondoLength))],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: ROUND_DRESSES.ring,
          },
        },
        sites: {
          hondo: {
            at: [0, hondoY, loopRadius],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "point" },
          },
          eye: {
            at: [0, hondoY, M.plus(loopRadius, M.times(0.5, hondoLength))],
            surface: { type: "point" },
          },
          tail: {
            at: [0, hondoY, M.plus(loopRadius, hondoLength)],
            surface: { type: "point" },
          },
        },
      },
      spokeAndCoils: {
        solids: {
          spoke: {
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
            shape: {
              type: "strut",
              radius,
              from: { part: null, offset: { y: hondoY, z: M.plus(loopRadius, hondoLength) } },
              to: { part: null, offset: { y: radius, z: handZ } },
            },
          },
        },
        sites: {
          spoke: {
            at: [0, radius, handZ],
            surface: { type: "span", length: holdLength, radius: diameter },
          },
          ...(coils === 0 ? {} : {
            coils: {
              at: [0, radius, M.less(coilZ, coilRadius)],
              surface: { type: "span", length: holdLength, radius: M.times(0.5 * coils, diameter) },
            },
          }),
        },
      },
    },
    ...(coils === 0 ? {} : {
      mounts: {
        coils: {
          body: "spokeAndCoils",
          at: [0, radius, coilZ] as const,
          part: standingRow("spokeAndCoils", "coil", {
            shape: { type: "line", along: "y", align: "min" },
            count: coils,
            spacing: diameter,
            first: 0,
          }, {
            shape: { type: "torus", radius: coilRadius, tube: radius, segments: rounds },
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
          }, ROUND_DRESSES.ring),
        },
      },
    }),
    joints: {
      close: {
        type: "slide",
        parent: "loop",
        child: "hondo",
        at: [0, hondoY, loopRadius],
        turn: PART_FRAMES.Y_TO_NEG_Z,
        range: [0, closeTravel],
      },
      draw: {
        type: "slide",
        parent: "loop",
        child: "spokeAndCoils",
        at: [0, radius, handZ],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [0, M.times(GIVEN, closeTravel)],
        drive: "follower",
      },
    },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "ropeLength",
          terms: [
            { coordinate: { of: "draw" }, factor: 1 },
            { coordinate: { of: "close" }, factor: -GIVEN },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    },
    totalKg: massKg,
  });
  return statedCounts(assembly, "lariat", {
    turns: { count: turns, least: 1, reason: "The rope left over lies in a coil." },
    lengths: { count: lengths, least: 4, reason: "The rope bends round a ring in straight lengths." },
  });
}
