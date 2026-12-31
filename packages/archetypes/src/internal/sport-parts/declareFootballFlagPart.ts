import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { placedPort } from "../part-templates/placedPort";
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

  const strips = { dimension: "{strip.count}" };
  const belt = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      { base: placedPort({ accepts: "both" }), mount: placedPort({}) },
      { mount: { frame: placedPort({}).frame, surface: { type: "point" } } },
    ),
  );
  const count = { name: "lengths", value: lengths, least: 1, reason: "A flag hangs in one length at least." };
  const mount = AutoMovieArchetypePart.ref("belt", "mount");
  const drop: Measure = { operator: "/", left: length, right: strips };
  const middle: Measure = MEASURE.times(-0.5, drop);
  const strip = declareStandingBodies({
    base: "strip",
    bodies: {
      strip: {
        solids: {
          cloth: {
            material: "fabric",
            color: colors.flag,
            weight: { type: "measured", kg: MEASURE.over(massKg, strips) },
            shape: { type: "box", width, height: drop, depth: thickness },
            at: [0, middle, 0],
            drawing: APPARATUS_DRESSES.sheetZ,
          },
        },
        ports: {
          upper: { at: [0, 0, 0], turn: PART_FRAMES.Y_TO_POS_X, accepts: "base" },
          lower: { at: [0, MEASURE.times(-1, drop), 0], turn: PART_FRAMES.Y_TO_POS_X },
        },
        sites: {
          // The middle of an even number of strips is the fold above the middle one.
          grip: {
            at: [0, middle, 0],
            surface: { type: "span", length: drop, radius: MEASURE.times(0.5, thickness) },
          },
          foldGrip: {
            at: [0, 0, 0],
            surface: { type: "span", length: drop, radius: MEASURE.times(0.5, thickness) },
          },
          tip: {
            at: [0, MEASURE.times(-1, drop), 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
        },
      },
    },
  });
  const grip = (name: string): IAutoMoviePartAssembly.IGroupBody => {
    const held = AutoMovieArchetypePart.ref("strip", name, "{strip}");
    return { ports: { grip: held }, sites: { grip: held } };
  };
  const tip = AutoMovieArchetypePart.ref("strip", "tip", "{strip}");
  return AutoMovieArchetypePart.assemble({
    base: "belt",
    uses: { belt },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("belt", "base"), mount },
    sites: { mount },
    groups: [
      {
        index: "strip", count, first: 1,
        atFirst: {
          uses: {
            strip: AutoMovieArchetypePart.use(strip, {
              course: {
                count: lengths,
                least: 1,
                first: 1,
                chain: {
                  from: "lower",
                  to: "upper",
                  joint: { type: "hinge", range: [MEASURE.times(-1, fold), fold] },
                  control: "fold",
                },
              },
            }),
          },
        },
        atMiddle: grip("grip"),
        atLast: { ports: { tip }, sites: { tip } },
      },
      // With an even number of strips, the next strip starts at the centre fold.
      { index: "strip", count, first: 1, extra: 1, atMiddle: grip("foldGrip") },
    ],
  });
}
