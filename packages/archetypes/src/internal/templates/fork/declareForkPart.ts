import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeFork } from "../../../templates/props/AutoMovieArchetypeFork";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function steel(allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared("steel") : AutoMovieArchetypeMatter.weighed("steel");
  return { ...base, color };
}

/** A steel fork on its butt built from a handle bar, bridge block and tine block. */
export function declareForkPart(
  params: AutoMovieArchetypeFork.IPartParams,
  reference: typeof AutoMovieArchetypeFork.REFERENCE,
  colors: typeof AutoMovieArchetypeFork.COLORS,
): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 0.19;
  const blade: Measure = params.blade ?? reference.blade;
  const bladeWidth: Measure = params.bladeWidth ?? reference.bladeWidth;
  const gripDiameter: Measure = params.gripDiameter ?? reference.gripDiameter;
  const sheet: Measure = params.sheet ?? 0.002;
  const tineLength: Measure = params.tineLength ?? AutoMovieArchetypeMeasure.product([0.75, blade]);
  const foot: Measure = AutoMovieArchetypeMeasure.difference(length, blade);
  const bridge: Measure = AutoMovieArchetypeMeasure.difference(blade, tineLength);
  const gripLength: Measure = params.gripLength ?? 0.12;
  const authored = params.length !== undefined || params.blade !== undefined ||
    params.bladeWidth !== undefined || params.tineLength !== undefined ||
    params.sheet !== undefined || params.gripDiameter !== undefined ||
    params.gripLength !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : 0.045);
  const palette = { ...colors, ...params.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const halfTine = AutoMovieArchetypeMeasure.product([0.5, tineLength]);
  const gripY = AutoMovieArchetypeMeasure.difference(foot, AutoMovieArchetypeMeasure.product([0.5, gripLength]));
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: steel(allocated, palette.handle),
      length: foot,
      radius,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, gripY, 0], out: [0, 0, 1], along: [0, 1, 0] },
        surface: { type: "span", length: gripLength, radius },
        material: "steel",
      },
    },
  };
  const bridgeLeaf = AutoMovieArchetypeBlock.part({
    matter: steel(allocated, palette.tines),
    width: bladeWidth,
    height: bridge,
    depth: sheet,
  });
  const tines: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: steel(allocated, palette.tines),
      width: bladeWidth,
      height: tineLength,
      depth: sheet,
    }),
    sites: {
      face: {
        frame: { type: "facing", xyz: [0, halfTine, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "rectangle", width: bladeWidth, depth: sheet },
        material: "steel",
      },
    },
  };
  return AutoMovieArchetypePart.assemble({
    base: "handle",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      handle: AutoMovieArchetypePart.use(handle),
      bridge: AutoMovieArchetypePart.use(bridgeLeaf),
      tines: AutoMovieArchetypePart.use(tines),
    },
    joins: {
      bridge: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("handle", "top"), AutoMovieArchetypePart.ref("bridge", "base")),
      tines: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bridge", "top"), AutoMovieArchetypePart.ref("tines", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("handle", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      face: AutoMovieArchetypePart.ref("tines", "face"),
    },
  });
}
