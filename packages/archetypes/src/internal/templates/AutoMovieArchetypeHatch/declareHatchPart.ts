import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeHatch } from "../../../templates/architecture/AutoMovieArchetypeHatch";
import { HATCH_CONSTANTS } from "./HATCH_CONSTANTS";
const { HATCH_BANDS, HATCH_BUILD, HATCH_COLOR, HATCH_UNITS } = HATCH_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function steelLeaf(width: M, height: M, depth: M, color: string, share: number): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width, height, depth }, material: "steel", color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    drawing: BOARD_DRAWING,
  });
}

/** Declare a steel roof hatch with curb, hinged cover, underside `push` and `mouth`. */
export function declareHatchPart(params: AutoMovieArchetypeHatch.IPartParams = {}): IAutoMoviePartAssembly {
  const build = { ...HATCH_BUILD, ...params.build };
  const color = params.color ?? HATCH_COLOR;
  const { width, length, curb, wall, cover, swing } = build;
  const mass: M = params.mass ?? HATCH_BANDS.mass!.value;

  const walls: M = mul([2, wall]);
  const outer: M = sum([length, walls]);
  const end: M = mul([0.5, sum([width, wall])]);
  const side: M = mul([0.5, sum([length, wall])]);
  const midY: M = mul([0.5, curb]);
  const mouthSite = AutoMovieArchetypeContact.opening({
    width: length,
    height: width,
    depth: wall,
    frame: place([0, curb, mul([0.5, width])], [0, 0, -1], [1, 0, 0]),
  });
  const pushSite = AutoMovieArchetypeContact.pad({
    width: length,
    depth: width,
    frame: place([0, 0, mul([0.5, sum([width, walls])])], [0, -1, 0], [1, 0, 0]),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    curb: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          base: { frame: place([0, 0, 0]), accepts: "both" },
          "curb-ladder": { frame: place([0, midY, end]), accepts: "support" },
          "curb-hinge": { frame: place([0, midY, mul([-1, end])]), accepts: "support" },
          "curb-left": { frame: place([side, midY, 0]), accepts: "support" },
          "curb-right": { frame: place([mul([-1, side]), midY, 0]), accepts: "support" },
          hinge: { frame: place([0, curb, mul([-0.5, sum([width, walls])])], [-1, 0, 0], [0, 0, 1]), accepts: "support" },
          mouth: { frame: mouthSite.frame, accepts: "support" },
        },
        { mouth: mouthSite },
      ),
    ),
    "curb-ladder": AutoMovieArchetypePart.use(steelLeaf(outer, curb, wall, color, 1)),
    "curb-hinge": AutoMovieArchetypePart.use(steelLeaf(outer, curb, wall, color, 1)),
    "curb-left": AutoMovieArchetypePart.use(steelLeaf(wall, curb, width, color, 1)),
    "curb-right": AutoMovieArchetypePart.use(steelLeaf(wall, curb, width, color, 1)),
    cover: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: outer, height: cover, depth: sum([width, walls]) }, material: "steel", color, weight: { type: "allocated", share: 2 } },
        ports: { hinge: { frame: place([0, mul([-0.5, cover]), mul([-0.5, sum([width, walls])])], [-1, 0, 0], [0, 0, 1]), accepts: "base" }, push: { frame: pushSite.frame, accepts: "support" } },
        sites: { push: pushSite },
        drawing: BOARD_DRAWING,
      }),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    "curb-ladder": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("curb", "curb-ladder"), AutoMovieArchetypePart.ref("curb-ladder", "origin")),
    "curb-hinge": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("curb", "curb-hinge"), AutoMovieArchetypePart.ref("curb-hinge", "origin")),
    "curb-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("curb", "curb-left"), AutoMovieArchetypePart.ref("curb-left", "origin")),
    "curb-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("curb", "curb-right"), AutoMovieArchetypePart.ref("curb-right", "origin")),
    hinge: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("curb", "hinge"), AutoMovieArchetypePart.ref("cover", "hinge"), [0, swing]),
  };

  return AutoMovieArchetypePart.assemble({
    base: "curb",
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeHatch.Dimension>({
      family: "hatch",
      units: HATCH_UNITS,
      bands: params.build === undefined ? HATCH_BANDS : {},
      ...(typeof mass === "number" ? { fixed: { mass } } : {}),
      limits: { mass: AutoMovieArchetypeDraw.limitPositive("kg", "A positive roof hatch mass.") },
    }),
    uses,
    joins,
    controls: { hinge: { joint: "hinge" } },
    ports: {
      base: AutoMovieArchetypePart.ref("curb", "base"),
      mouth: AutoMovieArchetypePart.ref("curb", "mouth"),
      push: AutoMovieArchetypePart.ref("cover", "push"),
    },
    sites: {
      mouth: AutoMovieArchetypePart.ref("curb", "mouth"),
      push: AutoMovieArchetypePart.ref("cover", "push"),
    },
    totalKg: mass,
  });
}
