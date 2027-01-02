import { COMB_REFERENCE } from "./COMB_REFERENCE";
import { COMB_COLORS } from "./COMB_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeComb } from "../../../templates/props/AutoMovieArchetypeComb";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const TEETH = {
  count: 38,
  gap: AutoMovieArchetypeMeasure.ratio(2, 3),
  height: 0.6,
  thickness: 0.6,
} as const;

const POLYPROPYLENE_KG_PER_M3: number = 900;

/** A pocket comb along `+Z` on its teeth, its eased spine above them, with repeated tooth finish. */
export function declareCombPart(
  params: AutoMovieArchetypeComb.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeComb.REFERENCE = COMB_REFERENCE;
  const colors: typeof AutoMovieArchetypeComb.COLORS = COMB_COLORS;
  const length: Measure = params.length ?? reference.length;
  const width: Measure = params.width ?? reference.width;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const toothHeight: Measure =
    params.toothHeight ?? AutoMovieArchetypeMeasure.product([TEETH.height, width]);
  const toothThickness: Measure =
    params.toothThickness ?? AutoMovieArchetypeMeasure.product([TEETH.thickness, thickness]);
  const count: number = params.teeth ?? TEETH.count;
  const gap: Measure = params.toothGap ?? TEETH.gap;
  const authored: boolean =
    params.length !== undefined ||
    params.width !== undefined ||
    params.thickness !== undefined ||
    params.toothHeight !== undefined ||
    params.toothThickness !== undefined ||
    params.teeth !== undefined ||
    params.toothGap !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const run: Measure = AutoMovieArchetypeMeasure.sum([
    count,
    AutoMovieArchetypeMeasure.product([gap, AutoMovieArchetypeMeasure.difference(count, 1)]),
  ]);
  const share: Measure = AutoMovieArchetypeMeasure.ratio(1, run);
  const spineHeight: Measure = AutoMovieArchetypeMeasure.difference(width, toothHeight);
  const spineColor: string = params.colors?.spine ?? colors.spine;
  const teethColor: string = params.colors?.teeth ?? colors.teeth;
  const halfThickness: Measure = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const halfToothHeight: Measure = AutoMovieArchetypeMeasure.product([0.5, toothHeight]);

  const spineBlock: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
    matter: allocated
      ? { ...AutoMovieArchetypeMatter.shared("plastic"), color: spineColor }
      : { ...AutoMovieArchetypeMatter.weighed("plastic"), color: spineColor },
    width: thickness,
    height: spineHeight,
    depth: length,
    drawing: AutoMovieArchetypeFinish.eased({ edge: 0.2 }),
  });
  const spine: IAutoMoviePartLeaf = {
    ...spineBlock,
    sites: {
      grip: {
        frame: { type: "facing", xyz: [halfThickness, 0, 0], out: [1, 0, 0], along: [0, 0, 1] },
        surface: { type: "rectangle", width: length, depth: spineHeight },
        material: "plastic",
      },
    },
  };

  const teethWeight: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf["element"]["weight"], string> =
    totalKg !== undefined
      ? {
          type: "density",
          kgPerM3: AutoMovieArchetypeMeasure.product([
            count,
            POLYPROPYLENE_KG_PER_M3,
            share,
          ]),
        }
      : {
          type: "density",
          kgPerM3: POLYPROPYLENE_KG_PER_M3,
          stock: {
            count,
            shape: {
              type: "box",
              width: toothThickness,
              height: toothHeight,
              depth: AutoMovieArchetypeMeasure.product([share, length]),
            },
          },
        };

  const teethBlock: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
    matter: {
      material: "plastic",
      color: teethColor,
      weight: teethWeight,
    },
    width: toothThickness,
    height: toothHeight,
    depth: length,
    drawing: {
      type: "finish",
      bodies: [
        {
          size: { z: share },
          at: { z: AutoMovieArchetypeMeasure.difference(share, 1) },
          form: { type: "block", unit: "z", edge: 0.2, cut: true },
          repeat: {
            type: "row",
            count,
            step: {
              z: AutoMovieArchetypeMeasure.product([
                2,
                AutoMovieArchetypeMeasure.sum([1, gap]),
                share,
              ]),
            },
          },
        },
      ],
    },
  });
  const teeth: IAutoMoviePartLeaf = {
    ...teethBlock,
    sites: {
      face: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([-1, halfToothHeight]), 0],
          out: [0, -1, 0],
          along: [0, 0, 1],
        },
        surface: { type: "rectangle", width: length, depth: toothThickness },
        material: "plastic",
      },
    },
  };

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    spineMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, toothHeight, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      teeth: AutoMovieArchetypePart.use(teeth),
      spine: AutoMovieArchetypePart.use(spine),
    },
    joins: {
      teeth: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("teeth", "base"),
      ),
      spine: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "spineMount"),
        AutoMovieArchetypePart.ref("spine", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      face: AutoMovieArchetypePart.ref("teeth", "face"),
      grip: AutoMovieArchetypePart.ref("spine", "grip"),
    },
  });
}
