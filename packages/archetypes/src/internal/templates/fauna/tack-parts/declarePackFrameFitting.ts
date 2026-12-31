import type { IAutoMoviePartUse } from "@automovie/interface";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { tintedFitting } from "../animal-parts/tintedFitting";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { QUADRUPED_EQUIPMENT_COLORS } from "../quadruped-equipment/QUADRUPED_EQUIPMENT_COLORS";
import { declareOpenHook } from "./declareOpenHook";
import { measureBarrelBend } from "./measureBarrelBend";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

/**
 * A side pad under a rail on each flank, a rail beside each that bears on the barrel, two
 * crossbars over the back on posts, and a load hook outside each pad.
 *
 * The pads keep their clearance from the flanks, and the crossbars theirs from the back and
 * from the highest hump.
 *
 * @param stated What differs from the stock colors.
 * @param hump Highest point of the humps over the back, metres; zero without any.
 */
export function declarePackFrameFitting(
  figure: IQuadrupedFigure,
  {
    length,
    width,
    thickness,
    railRadius,
    clearance,
    hook,
  }: Readonly<AutoMovieArchetypeQuadrupedEquipment.IPack>,
  stated: AutoMovieArchetypeQuadrupedEquipment.IParams["colors"],
  hump: Measure,
): IQuadrupedFitting {
  const colors = { ...QUADRUPED_EQUIPMENT_COLORS, ...stated };
  const { barrel, back } = figure;
  const wood = {
    material: "wood",
    color: colors.frame,
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.oak },
  } as const;
  const bar = (from: Point, to: Point): IStandingBodies.IWeighed => ({
    ...strutBetween(from, to, railRadius),
    ...wood,
  });
  const bend = measureBarrelBend(figure);
  /** The pad's middle beside the median plane, and its rail over the floor. */
  const out: Measure = MEASURE.plus(barrel.across, clearance, MEASURE.times(0.5, thickness));
  const rail: Measure = MEASURE.plus(barrel.axis, MEASURE.times(0.5, width), railRadius);
  /** Straight in from the rail to the barrel's skin: level beside its upright flank. */
  const aside: Measure = MEASURE.less(out, bend.beside);
  const above: Measure = MEASURE.most(0, MEASURE.less(rail, bend.height));
  const bridge: Measure = MEASURE.plus(back, hump, clearance, railRadius);
  const ends = [["Back", MEASURE.times(-0.5, length)], ["Front", MEASURE.times(0.5, length)]] as const;
  // In a bearing's own frame X runs along the trunk and Y points from
  // the shoulder's centre to the rail. The same frame covers a flat flank.
  const contact: Measure = MEASURE.plus(bend.radius, railRadius);
  const contactDim: Measure = { dimension: "contact" };
  const reach: Measure = { dimension: "reach" };
  const bearingBody = declareStandingBodies({
    base: "support",
    bodies: {
      support: {
        solids: {
          bearing: bar([MEASURE.times(-0.5, length), contactDim, 0], [MEASURE.times(0.5, length), contactDim, 0]),
          ...Object.fromEntries(ends.map(([end, z]) => [
            `link${end}`, bar([z, contactDim, 0], [z, reach, 0]),
          ])),
        },
      },
    },
  });
  const bearing: IAutoMoviePartUse = AutoMovieArchetypePart.use(bearingBody, {
    draw: {
      family: "packBearing",
      units: { aside: "m", above: "m", contact: "m", reach: "m" },
      laws: { reach: { type: "distance", offsets: ["aside", "above"] } },
    },
    bindings: { aside, above, contact },
  });
  const sides = ([["left", 1], ["right", -1]] as const).map(([side, sign]) => {
    const at = (x: Measure, y: Measure, z: Measure): Point => [MEASURE.times(sign, x), y, z];
    const load = declareOpenHook(
      `${side}Hook`,
      hook,
      at(out, rail, 0),
      // Against the pad's outer face.
      at(MEASURE.plus(out, MEASURE.times(0.5, thickness), hook.radius), rail, 0),
    );
    return {
      mount: [`${side}Bearing`, {
        part: bearing,
        at: at(bend.beside, MEASURE.least(rail, bend.height), 0),
        turn: { along: [0, 0, 1], out: at(aside, above, 0) },
      }] as const,
      solids: {
        [`${side}FramePad`]: {
          shape: { type: "box", width: thickness, height: width, depth: length },
          at: at(out, barrel.axis, 0),
          ...wood,
        },
        [`${side}Rail`]: bar(at(out, rail, MEASURE.times(-0.5, length)), at(out, rail, MEASURE.times(0.5, length))),
        ...Object.fromEntries(
          ends.map(([end, z]) => [
            `${side}Post${end}`, bar(at(out, rail, z), at(out, bridge, z)),
          ]),
        ),
        ...load.solids,
      } satisfies Record<string, IStandingBodies.Solid>,
      site: [`${side}Load`, { at: load.face, holds: {}, surface: { type: "point" } }] as [
        string,
        IStandingBodies.ISite,
      ],
    };
  });
  const pack: IQuadrupedFitting = {
    on: {
      trunk: {
        mounts: Object.fromEntries(sides.map(({ mount }) => mount)),
        solids: {
          ...Object.assign({}, ...sides.map(({ solids }) => solids)),
          ...Object.fromEntries(
            ends.map(([end, z]): [string, IStandingBodies.Solid] => [
              `bridge${end}`,
              bar([MEASURE.times(-1, out), bridge, z], [out, bridge, z]),
            ]),
          ),
        },
        sites: Object.fromEntries(sides.map(({ site }) => site)),
      },
    },
  };
  return tintedFitting(pack, colors.frame, colors.hook);
}
