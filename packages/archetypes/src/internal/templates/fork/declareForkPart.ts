import { FORK_REFERENCE } from "./FORK_REFERENCE";
import { FORK_COLORS } from "./FORK_COLORS";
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

/** A steel fork on its butt with individually spaced tines on a common bridge. */
export function declareForkPart(
  params: AutoMovieArchetypeFork.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFork.REFERENCE = FORK_REFERENCE;
  const colors: typeof AutoMovieArchetypeFork.COLORS = FORK_COLORS;
  const length: Measure = params.length ?? 0.19;
  const blade: Measure = params.blade ?? reference.blade;
  const bladeWidth: Measure = params.bladeWidth ?? reference.bladeWidth;
  const gripDiameter: Measure = params.gripDiameter ?? reference.gripDiameter;
  const sheet: Measure = params.sheet ?? 0.002;
  const tineLength: Measure = params.tineLength ?? AutoMovieArchetypeMeasure.product([0.75, blade]);
  const foot: Measure = AutoMovieArchetypeMeasure.difference(length, blade);
  const bridge: Measure = AutoMovieArchetypeMeasure.difference(blade, tineLength);
  const gripLength: Measure = AutoMovieArchetypeMeasure.least([foot, params.gripLength ?? 0.12]);
  const authored = params.length !== undefined || params.blade !== undefined ||
    params.bladeWidth !== undefined || params.tineLength !== undefined ||
    params.sheet !== undefined || params.gripDiameter !== undefined ||
    params.gripLength !== undefined || params.tines !== undefined ||
    params.tineGap !== undefined || params.handle !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : 0.045);
  const palette = { ...colors, ...params.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const count = params.tines ?? 4;
  const gap = params.tineGap ?? 1;
  // Each gap is a multiple of a tine's width. Only the counted group reads this quotient.
  const width = AutoMovieArchetypeMeasure.ratio(bladeWidth, count + (count - 1) * gap);
  const offset = AutoMovieArchetypeMeasure.product<string>([{ dimension: "{tine.previous}" }, 1 + gap]);
  const x = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, bladeWidth]),
    AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([0.5, offset]), width]),
  );
  const gripY = AutoMovieArchetypeMeasure.difference(foot, AutoMovieArchetypeMeasure.product([0.5, gripLength]));
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: steel(allocated, palette.handle),
      length: foot,
      radius,
      by: "top",
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, gripY, 0], out: [0, 0, 1], along: [0, 1, 0] },
        surface: { type: "span", length: gripLength, radius },
        material: "steel",
      },
    },
  };
  const halfBridge = AutoMovieArchetypeMeasure.product([0.5, bridge]);
  const bridgeLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: steel(allocated, palette.tines),
      width: bladeWidth,
      height: bridge,
      depth: sheet,
    }),
    sites: {
      face: {
        frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.sum([halfBridge, tineLength]), 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "rectangle", width: bladeWidth, depth: sheet },
        material: "steel",
      },
    },
  };
  return AutoMovieArchetypePart.assemble({
    base: "mount",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        head: { frame: { xyz: [0, foot, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
        handle: { frame: { xyz: [0, foot, 0], xyzw: [1, 0, 0, 0] }, accepts: "support" },
      })),
      handle: params.handle === undefined
        ? AutoMovieArchetypePart.use(handle)
        : "part" in params.handle ? params.handle : AutoMovieArchetypePart.use(params.handle),
      bridge: AutoMovieArchetypePart.use(bridgeLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "handle"), AutoMovieArchetypePart.ref("handle", "base")),
      bridge: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "head"), AutoMovieArchetypePart.ref("bridge", "base")),
    },
    groups: [{
      index: "tine",
      first: 1,
      count: { name: "tines", value: count, least: 2, reason: "A fork has two tines at least." },
      each: {
        childPorts: {
          bridge: {
            "tine{tine}": { frame: { xyz: [x, halfBridge, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
          },
        },
        uses: {
          "tine{tine}": AutoMovieArchetypePart.use(AutoMovieArchetypeBlock.part({
            matter: steel(allocated, palette.tines),
            width,
            height: tineLength,
            depth: sheet,
          })),
        },
        joins: {
          "tine{tine}": AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("bridge", "tine{tine}"),
            AutoMovieArchetypePart.ref("tine{tine}", "base"),
          ),
        },
      },
    }],
    ports: { base: AutoMovieArchetypePart.ref("mount", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      face: AutoMovieArchetypePart.ref("bridge", "face"),
    },
  });
}
