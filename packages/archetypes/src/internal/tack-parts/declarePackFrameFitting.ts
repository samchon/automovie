import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { tintedFitting } from "../animal-parts/tintedFitting";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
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
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.oak },
  } as const;
  const bar = (from: Point, to: Point): IStandingBodies.IWeighed => ({
    ...strutBetween(from, to, railRadius),
    ...wood,
  });
  const bend = measureBarrelBend(figure);
  /** The pad's middle beside the median plane, and its rail over the floor. */
  const out: Measure = M.plus(barrel.across, clearance + thickness / 2);
  const rail: Measure = M.plus(barrel.axis, width / 2 + railRadius);
  /** Straight in from the rail to the barrel's skin: level beside its upright flank. */
  const aside: Measure = M.less(out, bend.beside);
  const above: Measure = M.most(0, M.less(rail, bend.height));
  const share: Measure = M.over(
    M.plus(bend.radius, railRadius),
    M.root(M.plus(M.times(aside, aside), M.times(above, above))),
  );
  const [bearing, bears]: readonly [Measure, Measure] = [
    M.plus(bend.beside, M.times(aside, share)),
    M.plus(M.least(rail, bend.height), M.times(above, share)),
  ];
  const bridge: Measure = M.plus(back, hump, clearance + railRadius);
  const ends = [["Back", -length / 2], ["Front", length / 2]] as const;
  const sides = ([["left", 1], ["right", -1]] as const).map(([side, sign]) => {
    const at = (x: Measure, y: Measure, z: number): Point => [M.times(sign, x), y, z];
    const load = declareOpenHook(
      `${side}Hook`,
      hook,
      at(out, rail, 0),
      // Against the pad's outer face.
      at(M.plus(out, thickness / 2 + hook.radius), rail, 0),
    );
    return {
      solids: {
        [`${side}FramePad`]: {
          shape: { type: "box", width: thickness, height: width, depth: length },
          at: at(out, barrel.axis, 0),
          ...wood,
        },
        [`${side}Rail`]: bar(at(out, rail, -length / 2), at(out, rail, length / 2)),
        [`${side}Bearing`]: bar(
          at(bearing, bears, -length / 2),
          at(bearing, bears, length / 2),
        ),
        ...Object.fromEntries(
          ends.flatMap(([end, z]): [string, IStandingBodies.Solid][] => [
            [`${side}Link${end}`, bar(at(bearing, bears, z), at(out, rail, z))],
            [`${side}Post${end}`, bar(at(out, rail, z), at(out, bridge, z))],
          ]),
        ),
        ...load.solids,
      } satisfies Record<string, IStandingBodies.Solid>,
      site: [`${side}Load`, { at: load.face, surface: { type: "point" } }] as [
        string,
        IStandingBodies.ISite,
      ],
    };
  });
  const pack: IQuadrupedFitting = {
    on: {
      trunk: {
        solids: {
          ...Object.assign({}, ...sides.map(({ solids }) => solids)),
          ...Object.fromEntries(
            ends.map(([end, z]): [string, IStandingBodies.Solid] => [
              `bridge${end}`,
              bar([M.times(-1, out), bridge, z], [out, bridge, z]),
            ]),
          ),
        },
        sites: Object.fromEntries(sides.map(({ site }) => site)),
      },
    },
  };
  return tintedFitting(pack, colors.frame, colors.hook);
}
