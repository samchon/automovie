import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { LADDER_BANDS } from "../building-access/LADDER_BANDS";
import { LADDER_COLOR } from "../building-access/LADDER_COLOR";
import { LADDER_LEANS } from "../building-access/LADDER_LEANS";
import { LADDER_UNITS } from "../building-access/LADDER_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";
import { standingRow } from "../part-templates/standingRow";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareLadderPartParams } from "./IDeclareLadderPartParams";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeLadder.Dimension;

/** What each rail and each rung weighs of the mass that is stated for a rung. */
const RAIL_SHARE: IStandingBodies.Measure = MEASURE.over(0.5, 1.4);
const RUNG_SHARE: IStandingBodies.Measure = MEASURE.over(0.4, 1.4);

/**
 * Declare an aluminium fixed or leaning ladder with feet at `Y = 0`,
 * `rung1..rungN` ribbed round grips facing `+Z`, and `leftRail`/`rightRail` tubes.
 *
 * The rails reach one spacing past the last rung. Without a rung they are one spacing long and
 * weigh what they do for one.
 */
export function declareLadderPart(
  params: IDeclareLadderPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeLadder.Kind = params.kind ?? "fixed";
  const color: string = params.color ?? LADDER_COLOR;

  return declareDrawnPart<Dimension>(
    {
      family: "ladder",
      units: LADDER_UNITS,
      bands: LADDER_BANDS[kind],
      limits: {
        rungs: countLimit(1, "A ladder has rungs.", MOST_COPIES),
        width: authoredLimit("m", "The rungs are clear between the rails."),
        rungDiameter: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive rung and rail diameter.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive ladder mass per rung.",
        },
        lean: {
          minimum: 0,
          maximum: 1,
          open: "maximum",
          unit: "",
          source: "A ladder rises from its foot toward the wall.",
        },
      },
    },
    {
      rungs: params.rungs ?? 8,
      spacing: params.spacing,
      width: params.width ?? (kind === "fixed" ? 0.41 : 0.35),
      rungDiameter: params.rungDiameter ?? 0.03,
      mass: params.mass ?? (kind === "fixed" ? 1.5 : 1),
      lean: params.lean ?? LADDER_LEANS[kind],
    },
    ({ rungs, spacing, width, rungDiameter, mass, lean }) => {
      const length = MEASURE.times(MEASURE.plus(rungs, 1), spacing);
      const radius = MEASURE.times(0.5, rungDiameter);
      const railHalfX = MEASURE.times(0.5, MEASURE.plus(width, rungDiameter));

      // Each rail includes a foot section even when the rung row is absent.
      const footKg = MEASURE.times(RAIL_SHARE, mass);
      const railKg = MEASURE.most(footKg, MEASURE.times(rungs, footKg));

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      for (const { name, sign } of [
        { name: "left", sign: 1 },
        { name: "right", sign: -1 },
      ] as const) {
        const x = MEASURE.times(sign, railHalfX);
        solids[`rail-${name}`] = {
          shape: roundRod(length, radius),
          at: [x, 0, 0],
          material: "aluminum",
          color,
          weight: { type: "measured", kg: railKg },
          drawing: dressOf(FIXTURE_DETAILS.ladder, "rail-left"),
        };
        sites[`${name}Rail`] = gripSite(
          length,
          radius,
          [x, MEASURE.times(0.5, length), 0],
          facing("+z", "+y"),
        );
      }

      const grips = { rung: { use: "rungs", name: "rung", each: "copy" as const } };
      const upright: IAutoMoviePartAssembly = declareStandingBodies({
        base: "ladder",
        bodies: { ladder: { solids, sites } },
        mounts: {
          // Each rung lies along the +Y of its row, which climbs the upright rails along its own +X.
          rungs: {
            body: "ladder",
            at: [0, spacing, 0],
            turn: facing("+x", "+y"),
            part: standingRow("ladder", "rung", {
              shape: { type: "line", along: "x", align: "min" },
              count: rungs,
              // The limit of `rungs` already reports a count that it refuses.
              least: 0,
              spacing,
              first: 1,
            }, {
              shape: { type: "cylinder", radius, height: width },
              material: "aluminum",
              color,
              weight: { type: "measured", kg: MEASURE.times(RUNG_SHARE, mass) },
            }, dressOf(FIXTURE_DETAILS.ladder, "rung"),
            gripSite(width, radius, [0, 0, 0], facing("-z", "+y"))),
          },
        },
        exports: { ports: grips, sites: grips },
      });

      return AutoMovieArchetypePart.assemble({
        base: "root",
        rig: { symmetries: sidesAlike([["leftRail", "rightRail"]]) },
        uses: {
          root: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame({
              base: placedPort({ accepts: "both" }),
              leanMount: placedPort({
                turn: {
                  turns: [{
                    axis: "x",
                    until: {
                      point: [0, length, 0],
                      plane: {
                        xyz: [0, 0, MEASURE.times(-1, MEASURE.times(lean, length))],
                        xyzw: PART_FRAMES.Y_TO_POS_Z,
                      },
                      within: { min: -90, max: 0 },
                    },
                  }],
                },
              }),
            }),
          ),
          ladder: AutoMovieArchetypePart.use(upright),
        },
        joins: {
          ladder: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "leanMount"), AutoMovieArchetypePart.ref("ladder", "base")),
        },
        ports: {
          base: AutoMovieArchetypePart.ref("root", "base"),
          leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
          rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
          rung: { use: "ladder", name: "rung", each: "copy" },
        },
        sites: {
          leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
          rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
          rung: { use: "ladder", name: "rung", each: "copy" },
        },
      });
    },
  );
}
