import { SPOON_REFERENCE } from "./SPOON_REFERENCE";
import { SPOON_COLORS } from "./SPOON_COLORS";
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
import type { AutoMovieArchetypeSpoon } from "../../../templates/props/AutoMovieArchetypeSpoon";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function steel(allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared("steel") : AutoMovieArchetypeMatter.weighed("steel");
  return { ...base, color };
}

/** A spoon composed from a straight handle bar and a turned bowl on a public rig. */
export function declareSpoonPart(
  params: AutoMovieArchetypeSpoon.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSpoon.REFERENCE = SPOON_REFERENCE;
  const colors: typeof AutoMovieArchetypeSpoon.COLORS = SPOON_COLORS;
  const length: Measure = params.length ?? reference.length;
  const bowl: Measure = params.bowl ?? reference.bowl;
  const gripDiameter: Measure = params.gripDiameter ?? reference.gripDiameter;
  const authored = params.length !== undefined || params.bowl !== undefined ||
    params.bowlWidth !== undefined || params.gripDiameter !== undefined ||
    params.gripLength !== undefined || params.bowlDepth !== undefined || params.sheet !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const palette = { ...colors, ...params.colors };
  const handleLength = AutoMovieArchetypeMeasure.difference(length, bowl);
  const gripLength: Measure = params.gripLength ?? handleLength;
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const bowlRadius = AutoMovieArchetypeMeasure.product([0.5, bowl]);
  const gripY = AutoMovieArchetypeMeasure.difference(handleLength, AutoMovieArchetypeMeasure.product([0.5, gripLength]));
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
      face: AutoMovieArchetypePart.ref("bowl", "face"),
    },
  });
}
