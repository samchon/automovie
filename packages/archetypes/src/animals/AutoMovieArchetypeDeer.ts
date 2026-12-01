import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { DeerCohorts } from "./deer/DeerCohorts";
import { createCohortQuadruped } from "./quadruped/createCohortQuadruped";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import { buildDeerBody } from "./deer/buildDeerBody";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedHeadAttachment } from "./AutoMovieArchetypeQuadrupedHeadAttachment";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";

/** Public operations for Auto Movie Archetype Deer. */
export namespace AutoMovieArchetypeDeer {
  /**
   * A coarse adult Boso sika reference with sex-matched controls and male
   * antlers.
   *
   * Body and antler means come from the 1995 study's October 1992/1993 sample,
   * with different trait counts. The skeletal controls use the older animals in
   * the 1997 skull/limb study; these are not paired specimens. The main-beam
   * base disk is seated inside the head capsule. Source tip width remains the
   * coarse beam-axis tip spacing; the finite tube ends do not reconstruct the
   * measured antler's outer tip surfaces.
   *
   * @param params Optional fixed adult cohort, authored mass, antler presence,
   *   timing coordinate and lead.
   * @param seed Without a fixed cohort, draws whole adult references uniformly;
   *   seedless construction retains the male reference. An explicit antler
   *   request admits only the sourced male reference.
   * @returns The model; bare selected male/female references use their
   *   respective 60.4/39.5 kg means.
   * @throws {AutoMovieArchetypeRefusal} For unsupported cohorts, female
   *   antlers, invalid mass/lead, or a lead without explicitly authored
   *   whole-model mass.
   */
  export function create(
    params: AutoMovieArchetypeDeer.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    createCohortQuadruped.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    if (params.lead !== undefined && params.mass === undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "deer",
        axis: "mass",
        value: null,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "kg" },
        reason:
          "the bare animal's cohort mean does not measure authored lead equipment",
        fix: "supply the complete authored model mass when adding equipment",
      });
    return createCohortQuadruped<DeerCohorts.Name>({
      kind: "deer",
      name: (cohort: DeerCohorts.Name): string =>
        cohort === "boso-adult-male"
          ? "adult male Boso sika prototype"
          : "adult female Boso sika prototype",
      names: DeerCohorts.NAMES,
      choices:
        params.antlers === true ? ["boso-adult-male"] : DeerCohorts.NAMES,
      reference: DeerCohorts.DEFAULT,
      cohort: params.cohort,
      references: DeerCohorts.MEASURES,
      body: (cohort: DeerCohorts.Name): AutoMovieArchetypeQuadrupedBody.IBody =>
        buildDeerBody(undefined, cohort),
      params,
      seed,
      prepare: (
        rig: AutoMovieArchetypeQuadrupedBody.IRig,
        cohort: DeerCohorts.Name,
      ): createCohortQuadruped.Addition | undefined => {
        if (cohort === "boso-adult-female") {
          if (params.antlers === true)
            throw new AutoMovieArchetypeRefusal({
              kind: "parameter",
              archetype: "deer",
              axis: "antlers",
              value: true,
              feasible: { kind: "alternatives", values: ["false"] },
              reason:
                "the female reference has no sourced male antler geometry",
              fix: "omit antlers or select the adult male reference",
            });
          return;
        }
        if (params.antlers === false) return;
        const radius: number =
          (AutoMovieArchetypeDeer.ANTLERS.baseLong +
            AutoMovieArchetypeDeer.ANTLERS.baseShort) /
          4;
        const base: IAutoMovieVector3 =
          AutoMovieArchetypeQuadrupedHeadAttachment.attach(
            rig,
            {
              x: rig.poll.x + rig.headRadius,
              y: rig.poll.y + rig.headRadius,
              z: rig.poll.z,
            },
            radius,
          );
        const root: number = base.x - rig.poll.x;
        const lateral: number =
          AutoMovieArchetypeDeer.ANTLERS.tipWidth / 2 - root;
        // A tip spacing wider than the beam leaves it no rise.
        const riseSquared: number =
          AutoMovieArchetypeDeer.ANTLERS.curve *
            AutoMovieArchetypeDeer.ANTLERS.curve -
          lateral * lateral;
        if (riseSquared <= 0)
          throw new RangeError(
            "The seated antler must preserve a positive beam rise at its declared length and tip spacing",
          );
        const rise: number = Math.sqrt(riseSquared);
        return (
          builder: AutoMovieArchetypeBuilder<
            createCohortQuadruped.Affordance,
            AutoMovieArchetypeQuadrupedBody.Dimension
          >,
        ): void => {
          for (const [side, sign] of [
            ["left", 1],
            ["right", -1],
          ] as const) {
            builder.rod(
              `${side}Antler`,
              radius,
              { x: rig.poll.x + sign * root, y: base.y, z: base.z },
              {
                x:
                  rig.poll.x +
                  (sign * AutoMovieArchetypeDeer.ANTLERS.tipWidth) / 2,
                y: base.y + rise,
                z: base.z,
              },
              { color: "#b2a184" },
            );
            for (
              let i: number = 1;
              i <= AutoMovieArchetypeDeer.CONSTRUCTION.tines;
              i++
            ) {
              const share: number =
                i / (AutoMovieArchetypeDeer.CONSTRUCTION.tines + 1);
              const startX: number =
                rig.poll.x + sign * (root + lateral * share);
              const startY: number = base.y + rise * share;
              const length: number =
                AutoMovieArchetypeDeer.ANTLERS.curve *
                AutoMovieArchetypeDeer.CONSTRUCTION.tineLength;
              builder.rod(
                `${side}AntlerTine${i}`,
                radius * AutoMovieArchetypeDeer.CONSTRUCTION.tineRadius,
                { x: startX, y: startY, z: base.z },
                {
                  x: startX,
                  y: startY + length * Math.SQRT1_2,
                  z: base.z + length * Math.SQRT1_2,
                },
                { color: "#b2a184" },
              );
            }
          }
        };
      },
    });
  }

  /**
   * Explicit previous adult-male reference; its bare mass still comes from the
   * source row.
   */
  export const REFERENCE: Readonly<Required<Pick<IParams, "cohort">>> = {
    cohort: "boso-adult-male",
  };

  /**
   * Bare reference mass may be omitted; authored equipment requires explicit
   * complete mass.
   */
  export interface IParams extends createCohortQuadruped.IParams {
    /**
     * Fix male4+ or female2+; seeded omission draws adults and equipment must
     * fit the whole unfixed palette.
     */
    cohort?: DeerCohorts.Name;

    /** Optional complete kilograms; the bare cohort mean when absent. */
    mass?: number;
    /**
     * Male antlers default on for males and off for females; true with an
     * explicit female cohort is refused.
     */
    antlers?: boolean;
  }

  /**
   * Ochiai and Asada 1995, Chiba 3(2):223-232, Table 7, printed p. 227 (PDF p.
   * 5): Boso males age four or more, measured in October 1992/1993. Table 1
   * gives 24 deer for each antler trait; left/right lengths and base diameters
   * were averaged per deer. The curve length, tip-to-tip width and base ellipse
   * diameters below convert its centimetre means to metres. Curve length
   * follows the antler, not a straight root-to-tip distance.
   * http://www.chiba-muse.or.jp/NATURAL/cms/wp-content/uploads/2024/01/journal_03-2_11ochiai.pdf
   * The body study samples different trait counts. The separate 1997 skull and
   * limb references come from older animals.
   */
  export const ANTLERS: Readonly<AutoMovieArchetypeDeer.IAntlers> = {
    curve: 0.489,
    tipWidth: 0.269,
    baseLong: 0.0347,
    baseShort: 0.028,
  };

  /**
   * Authored tines per beam and their length/main-beam and radius/main-beam
   * ratios.
   */
  export const CONSTRUCTION: Readonly<AutoMovieArchetypeDeer.IConstruction> = {
    tines: 2,
    tineLength: 0.28,
    tineRadius: 0.6,
  };

  /** A mature Boso stag's measured antler sizes, the shape of `ANTLERS`. */
  export interface IAntlers {
    /** Curve length along the antler, not root to tip, metres. */
    curve: number;

    /** Tip-to-tip width, metres. */
    tipWidth: number;

    /** Long diameter of the base ellipse, metres. */
    baseLong: number;

    /** Short diameter of the base ellipse, metres. */
    baseShort: number;
  }

  /** The antlers' authored tine layout, the shape of `CONSTRUCTION`. */
  export interface IConstruction {
    /** How many tines branch from each main beam. */
    tines: number;

    /** Each tine's length over the main beam's length, a ratio. */
    tineLength: number;

    /** Each tine's radius over the main beam's radius, a ratio. */
    tineRadius: number;
  }
}
