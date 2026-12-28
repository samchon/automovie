import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { builtCount } from "../authored-measures/builtCount";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { placedPort } from "../part-templates/placedPort";
import { statedCounts } from "../part-templates/statedCounts";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

const { INCH } = AutoMovieArchetypeUnits;

/**
 * One flag of a flag football belt hanging down along `-Y` from `mount` at `base`, divided into
 * hinged strips (`fold1..N-1`).
 *
 * A refused number of lengths leaves the bare `mount`, and the compiler reports it.
 */
export function declareFootballFlagPart(
  input: AutoMovieArchetypeFootballFlag.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: Measure = input.length ?? 15.5 * INCH;
  const width: Measure = input.width ?? 1.9 * INCH;
  const thickness: Measure = input.thickness ?? 0.06 * INCH;
  const fold: Measure = input.fold ?? 80;
  const lengths: number = input.lengths ?? 5;
  const massKg: Measure = input.massKg ?? 0.02;
  const colors = { ...SPORT_COLORS.footballFlag, ...input.colors };

  const strips: number = builtCount(lengths, 1);
  const belt = A.use(
    A.frame(
      { base: placedPort({ accepts: "both" }), mount: placedPort({}) },
      { mount: { frame: placedPort({}).frame, surface: { type: "point" } } },
    ),
  );
  const counts = {
    lengths: { count: lengths, least: 1, reason: "A flag hangs in one length at least." },
  };
  const mount = A.ref("belt", "mount");
  if (strips === 0)
    return statedCounts(
      A.assemble({
        base: "belt",
        uses: { belt },
        joins: {},
        ports: { base: A.ref("belt", "base"), mount },
        sites: { mount },
      }),
      "footballFlag",
      counts,
    );

  const drop: Measure = M.times(1 / strips, length);
  const middle: Measure = M.times(-0.5, drop);
  const strip = declareStandingBodies({
    base: "strip",
    bodies: {
      strip: {
        solids: {
          cloth: {
            material: "fabric",
            color: colors.flag,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: drop, depth: thickness },
            at: [0, middle, 0],
            drawing: APPARATUS_DRESSES.sheetZ,
          },
        },
        ports: {
          upper: { at: [0, 0, 0], turn: PART_FRAMES.Y_TO_POS_X, accepts: "base" },
          lower: { at: [0, M.times(-1, drop), 0], turn: PART_FRAMES.Y_TO_POS_X },
        },
        sites: {
          // The middle of an even number of strips is the fold above the middle one.
          grip: {
            at: [0, strips % 2 === 0 ? 0 : middle, 0],
            surface: { type: "span", length: drop, radius: M.times(0.5, thickness) },
          },
          tip: {
            at: [0, M.times(-1, drop), 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
        },
      },
    },
  });
  const held = {
    mount,
    grip: A.ref("strip", "grip", `${Math.floor(strips / 2) + 1}`),
    tip: A.ref("strip", "tip", `${strips}`),
  };
  return statedCounts(
    A.assemble({
      base: "belt",
      uses: {
        belt,
        strip: A.use(strip, {
          course: {
            count: strips,
            first: 1,
            chain: {
              from: "lower",
              to: "upper",
              joint: { type: "hinge", range: [M.times(-1, fold), fold] },
              control: "fold",
            },
          },
        }),
      },
      joins: {},
      ports: { base: A.ref("belt", "base"), ...held },
      sites: held,
      totalKg: massKg,
    }),
    "footballFlag",
    counts,
  );
}
