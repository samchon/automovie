import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { LACROSSE_CROSSE_BANDS } from "../sport-implements/LACROSSE_CROSSE_BANDS";
import { LACROSSE_CROSSE_REFERENCE } from "../sport-implements/LACROSSE_CROSSE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/**
 * A lacrosse crosse with an oval rim at the bottom, taut pocket strings behind it, and a round
 * shaft rising along `+Y`.
 */
export function declareLacrosseCrossePart(
  input: AutoMovieArchetypeLacrosseCrosse.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: Measure = input.length ?? bandMiddle(LACROSSE_CROSSE_BANDS.length!);
  const head: Measure = input.head ?? LACROSSE_CROSSE_REFERENCE.head;
  const width: Measure = input.width ?? LACROSSE_CROSSE_REFERENCE.width;
  const depth: Measure = input.depth ?? 0.025;
  const rim: Measure = input.rim ?? LACROSSE_CROSSE_REFERENCE.rim;
  const string: Measure = input.string ?? LACROSSE_CROSSE_REFERENCE.string;
  const pocketDepth: Measure = input.pocketDepth ?? LACROSSE_CROSSE_REFERENCE.pocketDepth;
  const ballDiameter: Measure = input.ballDiameter ?? LACROSSE_CROSSE_REFERENCE.ballDiameter;
  const massKg: Measure = input.massKg ?? 0.28;
  const stated: number = input.laces ?? 12;
  const laces: number = builtCount(stated, 0);
  const colors = { ...SPORT_COLORS.lacrosseCrosse, ...input.colors };

  const middle: Measure = M.times(0.5, head);
  const across: Measure = M.plus(M.times(0.5, width), rim);
  const up: Measure = M.less(middle, M.times(0.5, rim));
  const centre: Measure = M.plus(middle, M.times(0.5, rim));
  const throatY: Measure = M.plus(centre, up);
  const shaftRadius: Measure = M.times(0.5, depth);
  const stringRun: Measure = M.root(
    M.plus(M.times(across, across), M.times(pocketDepth, pocketDepth)),
  );
  const ballSeat: Measure = M.over(
    M.times(M.plus(M.times(0.5, ballDiameter), string), stringRun),
    across,
  );

  const solids: Record<string, IStandingBodies.Solid> = {
    shaft: {
      material: "composite",
      color: colors.shaft,
      weight: { type: "allocated" },
      shape: roundRod(M.less(length, throatY), shaftRadius),
      at: [0, throatY, 0],
      drawing: dressOf(SPORT_DRESSES.lacrosseCrosse, "shaft"),
    },
    rim: {
      material: "composite",
      color: colors.rim,
      weight: { type: "allocated" },
      shape: {
        type: "path",
        radius: rim,
        closed: true,
        round: true,
        points: [
          {
            center: { x: 0, y: centre },
            radii: { x: across, y: up },
            from: 90,
            to: -270,
          },
        ],
      },
    },
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    pocket: {
      at: [
        0,
        M.less(middle, M.times(0.5, ballDiameter)),
        M.less(ballSeat, pocketDepth),
      ],
      surface: { type: "point" },
    },
    scoop: {
      at: [0, M.times(0.5, rim), rim],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: M.times(2, rim) },
    },
    grip: roundGrip(
      [0, M.plus(throatY, M.times(0.5, M.less(length, throatY))), 0],
      M.less(length, head),
      shaftRadius,
      SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
    ),
    blade: {
      at: [0, middle, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: head },
    },
  };

  for (let i: number = 0; i < laces; i += 1) {
    const angle: number = 90 - (i * 360) / laces;
    const lx: Measure = M.times(across, M.cosine(angle));
    const ly: Measure = M.plus(centre, M.times(up, M.sine(angle)));
    solids[`mesh${i}`] = {
      material: "composite",
      color: colors.mesh,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: string,
        from: { part: null, offset: { x: lx, y: ly, z: 0 } },
        to: { part: null, offset: { x: 0, y: middle, z: M.times(-1, pocketDepth) } },
      },
    };
    sites[`lace${i}`] = {
      at: [lx, ly, 0],
      surface: { type: "point" },
    };
  }

  return declareStandingBodies({
    counts: {
      laces: { count: stated, least: 0, reason: "Laces run round the rim individually." },
    },
    base: "crosse",
    bodies: {
      crosse: {
        solids,
        sites,
      },
    },
    totalKg: massKg,
  });
}
