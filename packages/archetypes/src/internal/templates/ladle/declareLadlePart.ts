import { LADLE_REFERENCE } from "./LADLE_REFERENCE";
import { LADLE_COLORS } from "./LADLE_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeLadle } from "../../../templates/props/AutoMovieArchetypeLadle";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function steel(allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared("steel") : AutoMovieArchetypeMatter.weighed("steel");
  return { ...base, color };
}

/** A ladle composed from a straight handle bar and turned bowl with hook and face sites. */
export function declareLadlePart(
  params: AutoMovieArchetypeLadle.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeLadle.REFERENCE = LADLE_REFERENCE;
  const colors: typeof AutoMovieArchetypeLadle.COLORS = LADLE_COLORS;
  const length: Measure = params.length ?? 0.32;
  const bowl: Measure = params.bowl ?? 0.09;
  const gripDiameter: Measure = params.gripDiameter ?? reference.gripDiameter;
  const gripLength: Measure = params.gripLength ?? 0.12;
  const authored = params.length !== undefined || params.bowl !== undefined ||
    params.bowlWidth !== undefined || params.gripDiameter !== undefined ||
    params.gripLength !== undefined || params.bowlDepth !== undefined ||
    params.sheet !== undefined || params.hook !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : 0.218);
  const palette = { ...colors, ...params.colors };
  const handleLength = AutoMovieArchetypeMeasure.difference(length, bowl);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const bowlRadius = AutoMovieArchetypeMeasure.product([0.5, bowl]);
  const gripY = AutoMovieArchetypeMeasure.difference(handleLength, AutoMovieArchetypeMeasure.product([0.5, gripLength]));
  const hookZ = AutoMovieArchetypeMeasure.product([-1.25, gripDiameter]);
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: steel(allocated, palette.handle),
      length: handleLength,
      radius,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, gripY, 0], out: [0, 0, -1], along: [1, 0, 0] },
        surface: { type: "span", length: gripLength, radius },
        material: "steel",
      },
      hook: {
        frame: { type: "facing", xyz: [0, radius, hookZ], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "steel",
      },
    },
  };
  const bowlWidth = params.bowlWidth;
  const bowlDepth = params.bowlDepth;
  const bowlBase: IAutoMoviePartLeaf =
    bowlWidth !== undefined || bowlDepth !== undefined
      ? AutoMovieArchetypePart.leaf({
          element: {
            ...steel(allocated, palette.bowl),
            shape: {
              type: "ellipsoid",
              radii: {
                x: AutoMovieArchetypeMeasure.product([0.5, bowlWidth ?? bowl]),
                y: bowlRadius,
                z: AutoMovieArchetypeMeasure.product([0.5, bowlDepth ?? bowl]),
              },
            },
          },
          ports: {
            base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
          },
        })
      : AutoMovieArchetypeTurned.ball({
          matter: steel(allocated, palette.bowl),
          radius: bowlRadius,
          by: "middle",
        });
  const bowlLeaf: IAutoMoviePartLeaf = {
    ...bowlBase,
    sites: {
      face: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
        surface: { type: "round", radius: bowlRadius },
        material: "steel",
      },
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    bowlMount: {
      accepts: "support",
      frame: {
        type: "facing",
        xyz: [0, AutoMovieArchetypeMeasure.difference(length, bowlRadius), 0],
        out: [0, 1, 0],
        along: [1, 0, 0],
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      handle: AutoMovieArchetypePart.use(handle),
      bowl: AutoMovieArchetypePart.use(bowlLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("handle", "base")),
      bowl: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bowlMount"), AutoMovieArchetypePart.ref("bowl", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      hook: AutoMovieArchetypePart.ref("handle", "hook"),
      face: AutoMovieArchetypePart.ref("bowl", "face"),
    },
  });
}
